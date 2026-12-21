"""Idempotently register Movie Ranking v2 callback URIs on identity-service."""

from __future__ import annotations

import argparse
import json
import os
import sys
from typing import Any, Protocol

import httpx

DEFAULT_CLIENT_ID = "movie-ranking-web"
DEFAULT_DISPLAY_NAME = "Movie Ranking"
DEFAULT_REDIRECT_URIS: tuple[str, ...] = (
    "http://localhost:5173/api/v1/auth/callback",
    "https://movies.stephenmccray.com/api/v1/auth/callback",
)
DEFAULT_ALLOWED_SCOPES: tuple[str, ...] = (
    "openid",
    "profile",
    "email",
    "offline_access",
)


class SsmReader(Protocol):
    """Minimal SSM GetParameter protocol for reading admin key in-memory."""

    def get_parameter(self, *, Name: str, WithDecryption: bool = True) -> dict[str, Any]:
        """Read a single parameter from AWS SSM Parameter Store."""
        ...


def plan_client_registration(
    existing_items: list[dict[str, Any]],
    *,
    client_id: str = DEFAULT_CLIENT_ID,
    display_name: str = DEFAULT_DISPLAY_NAME,
    required_redirect_uris: tuple[str, ...] = DEFAULT_REDIRECT_URIS,
    replace_redirect_uris: bool = False,
) -> dict[str, Any]:
    """Compute create/update/unchanged plan while preserving existing redirect URIs."""
    current = next(
        (item for item in existing_items if str(item.get("client_id", "")).strip() == client_id),
        None,
    )
    if current is None:
        return {
            "action": "create",
            "client_id": client_id,
            "payload": {
                "client_id": client_id,
                "display_name": display_name,
                "redirect_uris": list(dict.fromkeys(required_redirect_uris)),
                "allowed_scopes": list(DEFAULT_ALLOWED_SCOPES),
                "is_public": True,
            },
        }

    existing_uris = [str(u).strip() for u in current.get("redirect_uris", []) if str(u).strip()]
    merged_uris = (
        list(dict.fromkeys(required_redirect_uris))
        if replace_redirect_uris
        else list(dict.fromkeys([*existing_uris, *required_redirect_uris]))
    )
    if merged_uris == existing_uris:
        return {"action": "unchanged", "client_id": client_id, "payload": {}}
    return {
        "action": "update",
        "client_id": client_id,
        "payload": {"redirect_uris": merged_uris},
    }


def apply_client_registration(
    http_client: httpx.Client,
    *,
    admin_key: str,
    client_id: str = DEFAULT_CLIENT_ID,
    display_name: str = DEFAULT_DISPLAY_NAME,
    required_redirect_uris: tuple[str, ...] = DEFAULT_REDIRECT_URIS,
    replace_redirect_uris: bool = False,
    apply: bool = False,
) -> dict[str, Any]:
    """Preview or apply OIDC client registration via /v1/admin/clients."""
    headers = {"X-Admin-Key": admin_key}
    list_resp = http_client.get("/v1/admin/clients", headers=headers)
    list_resp.raise_for_status()
    items = list(list_resp.json().get("items", []))
    plan = plan_client_registration(
        items,
        client_id=client_id,
        display_name=display_name,
        required_redirect_uris=required_redirect_uris,
        replace_redirect_uris=replace_redirect_uris,
    )
    if not apply:
        return {"applied": False, **plan}

    if plan["action"] == "create":
        resp = http_client.post("/v1/admin/clients", headers=headers, json=plan["payload"])
        resp.raise_for_status()
    elif plan["action"] == "update":
        resp = http_client.patch(
            f"/v1/admin/clients/{client_id}",
            headers=headers,
            json=plan["payload"],
        )
        resp.raise_for_status()
    return {"applied": True, **plan}


def _parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Idempotently register movie-ranking-v2 redirect URIs on identity-service."
    )
    parser.add_argument("--base-url", default="https://auth.stephenmccray.com")
    parser.add_argument("--client-id", default=DEFAULT_CLIENT_ID)
    parser.add_argument("--display-name", default=DEFAULT_DISPLAY_NAME)
    parser.add_argument("--redirect-uri", action="append", dest="redirect_uris", default=[])
    parser.add_argument("--replace-redirect-uris", action="store_true")
    parser.add_argument("--admin-key", default=os.environ.get("IDENTITY_ADMIN_API_KEY", ""))
    parser.add_argument("--admin-key-ssm", default="")
    parser.add_argument("--region", default="us-east-1")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--dry-run", action="store_true")
    mode.add_argument("--apply", action="store_true")
    return parser.parse_args(argv)


def main(
    argv: list[str] | None = None,
    *,
    http_client: httpx.Client | None = None,
    ssm_client: SsmReader | None = None,
) -> int:
    """CLI entrypoint for registering movie-ranking-web redirect URIs."""
    args = _parse_args(argv)
    admin_key = str(args.admin_key).strip()
    if not admin_key and args.admin_key_ssm:
        reader = ssm_client
        if reader is None:
            import boto3

            reader = boto3.client("ssm", region_name=args.region)
        resp = reader.get_parameter(Name=args.admin_key_ssm, WithDecryption=True)
        admin_key = str(resp.get("Parameter", {}).get("Value", "")).strip()

    if not admin_key:
        sys.stderr.write(
            "ERROR: --admin-key, IDENTITY_ADMIN_API_KEY, or --admin-key-ssm is required.\n"
        )
        return 1

    uris = tuple(args.redirect_uris) if args.redirect_uris else DEFAULT_REDIRECT_URIS
    if http_client is not None:
        result = apply_client_registration(
            http_client,
            admin_key=admin_key,
            client_id=args.client_id,
            display_name=args.display_name,
            required_redirect_uris=uris,
            replace_redirect_uris=bool(args.replace_redirect_uris),
            apply=bool(args.apply),
        )
    else:
        with httpx.Client(base_url=args.base_url.rstrip("/"), timeout=15.0) as client:
            result = apply_client_registration(
                client,
                admin_key=admin_key,
                client_id=args.client_id,
                display_name=args.display_name,
                required_redirect_uris=uris,
                replace_redirect_uris=bool(args.replace_redirect_uris),
                apply=bool(args.apply),
            )
    sys.stdout.write(json.dumps(result, indent=2) + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
