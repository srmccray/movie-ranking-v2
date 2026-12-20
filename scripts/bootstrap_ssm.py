"""Generate and safely apply /movie-ranking-v2/prod SSM SecureString parameters."""

from __future__ import annotations

import argparse
import json
import os
import secrets
import sys
from dataclasses import dataclass
from typing import Any, Protocol


class SsmClient(Protocol):
    """Minimal SSM GetParameter/PutParameter interface for dependency injection."""

    def get_parameter(self, *, Name: str, WithDecryption: bool = True) -> dict[str, Any]:
        """Read a single parameter from AWS SSM Parameter Store."""
        ...

    def put_parameter(
        self,
        *,
        Name: str,
        Value: str,
        Type: str,
        Overwrite: bool,
    ) -> Any:
        """Persist a single parameter into AWS SSM Parameter Store."""
        ...


@dataclass(frozen=True)
class BootstrapConfig:
    """Configuration options for generating SSM parameters."""

    prefix: str = "/movie-ranking-v2/prod"
    public_base_url: str = "https://movies-2.stephenmccray.com"
    identity_issuer: str = "https://auth.stephenmccray.com"
    identity_client_id: str = "movie-ranking-web"
    database_url: str = ""
    database_url_unpooled: str = ""
    tmdb_mode: str = "http"
    tmdb_api_key: str = ""
    bff_state_signing_key: str = ""
    identity_webhook_secret: str = ""


_SENSITIVE_SUFFIXES = (
    "DATABASE_URL",
    "DATABASE_URL_UNPOOLED",
    "TMDB_API_KEY",
    "BFF_STATE_SIGNING_KEY",
    "IDENTITY_WEBHOOK_SECRET",
)


def build_ssm_parameters(cfg: BootstrapConfig) -> dict[str, str]:
    """Build the ordered map of full SSM parameter names to values."""
    clean_prefix = "/" + cfg.prefix.strip("/")
    bff_key = cfg.bff_state_signing_key.strip() or secrets.token_urlsafe(32)
    webhook_secret = cfg.identity_webhook_secret.strip() or secrets.token_urlsafe(32)
    params: dict[str, str] = {
        f"{clean_prefix}/PUBLIC_BASE_URL": cfg.public_base_url.strip().rstrip("/"),
        f"{clean_prefix}/IDENTITY_ISSUER": cfg.identity_issuer.strip().rstrip("/"),
        f"{clean_prefix}/IDENTITY_CLIENT_ID": cfg.identity_client_id.strip(),
        f"{clean_prefix}/TMDB_MODE": cfg.tmdb_mode.strip() or "http",
        f"{clean_prefix}/BFF_STATE_SIGNING_KEY": bff_key,
        f"{clean_prefix}/IDENTITY_WEBHOOK_SECRET": webhook_secret,
    }
    if cfg.database_url.strip():
        params[f"{clean_prefix}/DATABASE_URL"] = cfg.database_url.strip()
    if cfg.database_url_unpooled.strip():
        params[f"{clean_prefix}/DATABASE_URL_UNPOOLED"] = cfg.database_url_unpooled.strip()
    if cfg.tmdb_api_key.strip():
        params[f"{clean_prefix}/TMDB_API_KEY"] = cfg.tmdb_api_key.strip()
    return params


def format_redacted_preview(params: dict[str, str]) -> dict[str, str]:
    """Redact secret values while keeping non-secret config readable for dry-run review."""
    preview: dict[str, str] = {}
    for name, value in params.items():
        if name.endswith(_SENSITIVE_SUFFIXES):
            preview[name] = f"[REDACTED len={len(value)}]"
        else:
            preview[name] = value
    return preview


def apply_ssm_parameters(
    params: dict[str, str],
    *,
    apply: bool = False,
    ssm_client: SsmClient | None = None,
    region_name: str = "us-east-1",
) -> dict[str, Any]:
    """Preview or write SSM SecureString parameters without printing secret values."""
    preview = format_redacted_preview(params)
    if not apply:
        return {"applied": False, "parameters": preview}

    if ssm_client is None:
        import boto3

        ssm_client = boto3.client("ssm", region_name=region_name)

    for name, value in params.items():
        ssm_client.put_parameter(
            Name=name,
            Value=value,
            Type="SecureString",
            Overwrite=True,
        )
    return {"applied": True, "parameters": preview}


def _read_ssm_secret(ssm_client: SsmClient, param_name: str) -> str:
    resp = ssm_client.get_parameter(Name=param_name, WithDecryption=True)
    return str(resp.get("Parameter", {}).get("Value", "")).strip()


def _parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Bootstrap /movie-ranking-v2/prod SSM parameters safely."
    )
    parser.add_argument("--prefix", default="/movie-ranking-v2/prod")
    parser.add_argument("--region", default="us-east-1")
    parser.add_argument("--public-base-url", default="https://movies-2.stephenmccray.com")
    parser.add_argument("--identity-issuer", default="https://auth.stephenmccray.com")
    parser.add_argument("--identity-client-id", default="movie-ranking-web")
    parser.add_argument("--database-url-env", default="DATABASE_URL")
    parser.add_argument("--database-url-unpooled-env", default="DATABASE_URL_UNPOOLED")
    parser.add_argument("--tmdb-api-key-env", default="TMDB_API_KEY")
    parser.add_argument("--copy-tmdb-key-from-ssm", default="")
    parser.add_argument("--tmdb-mode", default="http")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--dry-run", action="store_true")
    mode.add_argument("--apply", action="store_true")
    return parser.parse_args(argv)


def main(
    argv: list[str] | None = None,
    *,
    ssm_client: SsmClient | None = None,
) -> int:
    """CLI entrypoint for dry-run preview or SSM SecureString provisioning."""
    args = _parse_args(argv)
    client = ssm_client
    if client is None and (args.apply or args.copy_tmdb_key_from_ssm):
        import boto3

        client = boto3.client("ssm", region_name=args.region)

    tmdb_key = os.environ.get(args.tmdb_api_key_env, "").strip()
    if not tmdb_key and args.copy_tmdb_key_from_ssm and client is not None:
        tmdb_key = _read_ssm_secret(client, args.copy_tmdb_key_from_ssm)

    cfg = BootstrapConfig(
        prefix=args.prefix,
        public_base_url=args.public_base_url,
        identity_issuer=args.identity_issuer,
        identity_client_id=args.identity_client_id,
        database_url=os.environ.get(args.database_url_env, ""),
        database_url_unpooled=os.environ.get(args.database_url_unpooled_env, ""),
        tmdb_mode=args.tmdb_mode,
        tmdb_api_key=tmdb_key,
    )
    params = build_ssm_parameters(cfg)
    result = apply_ssm_parameters(
        params,
        apply=bool(args.apply),
        ssm_client=client,
        region_name=args.region,
    )
    sys.stdout.write(json.dumps(result, indent=2) + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
