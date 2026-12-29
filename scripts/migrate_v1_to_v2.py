"""One-shot CLI orchestrator for migrating v1 Neon ratings into v2 with parity verification."""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import sys
from pathlib import Path
from typing import Any

import httpx

_ROOT = Path(__file__).resolve().parent.parent
if str(_ROOT) not in sys.path:
    sys.path.insert(0, str(_ROOT))
_SRC = _ROOT / "src"
if str(_SRC) not in sys.path:
    sys.path.insert(0, str(_SRC))

from catalog.tmdb_adapter import TmdbMovieMetadataAdapter  # noqa: E402
from scripts.export_v1_ratings import export_v1_bundle  # noqa: E402


async def run_migration(
    *,
    v1_database_url: str | None,
    bundle_path: Path | None,
    email: str | None,
    user_id: str | None,
    tmdb_api_key: str | None,
    v2_base_url: str,
    v2_database_url: str | None = None,
    owner_id: str | None = None,
    token: str | None,
    apply: bool,
    skip_unresolved: bool,
    save_bundle: Path | None,
    summary_only: bool = False,
    transport: httpx.AsyncBaseTransport | None = None,
) -> dict[str, Any]:
    """Export (or load) a v1 bundle, print dry-run summary, and optionally apply + verify."""
    if bundle_path is not None:
        bundle: dict[str, Any] = json.loads(bundle_path.read_text(encoding="utf-8"))
    elif v1_database_url:
        port = TmdbMovieMetadataAdapter(tmdb_api_key) if tmdb_api_key else None
        bundle = await export_v1_bundle(
            database_url=v1_database_url,
            email=email,
            user_id=user_id,
            metadata_port=port,
            strict=False,
        )
    else:
        raise ValueError("Provide either --v1-database-url or --bundle.")

    if save_bundle is not None:
        save_bundle.parent.mkdir(parents=True, exist_ok=True)
        payload_text = json.dumps(bundle, indent=2, sort_keys=True) + "\n"
        save_bundle.write_text(payload_text, encoding="utf-8")

    unresolved = bundle.get("unresolved_manual_movies", [])
    if unresolved and not skip_unresolved:
        raise ValueError(
            f"Found {len(unresolved)} manual movie(s) without tmdb_id. "
            "Pass --tmdb-api-key to auto-match or --skip-unresolved to proceed."
        )

    api_payload = {
        "manifest": bundle["manifest"],
        "movies": bundle["movies"],
        "rankings": bundle["rankings"],
    }
    if not apply:
        if summary_only:
            return {
                "mode": "dry_run",
                "source_user": bundle.get("source_user"),
                "manifest": bundle["manifest"],
                "unresolved_manual_movies": unresolved,
            }
        return {"mode": "dry_run", "bundle": bundle}

    asgi_app: Any = None
    if not token and transport is None:
        if not v2_database_url or not owner_id:
            raise ValueError(
                "Provide --token OR both --v2-database-url and --owner-id with --apply."
            )
        from identity_client.testing import LocalIssuer

        from composition.app import create_app
        from core.config import Settings

        settings = Settings(
            app_env="local",
            database_url=v2_database_url,
            use_null_pool=True,
            tmdb_mode="http" if tmdb_api_key else "fake",
            tmdb_api_key=tmdb_api_key or "",
        )
        issuer = LocalIssuer(
            issuer=settings.identity_issuer,
            audience=settings.identity_client_id,
        )
        asgi_app = create_app(settings, verifier=issuer.verifier())
        token = issuer.mint_token(sub=owner_id)
        transport = httpx.ASGITransport(app=asgi_app)
        v2_base_url = "http://migration.local"

    headers = {"Authorization": f"Bearer {token}"}
    try:
        async with httpx.AsyncClient(
            base_url=v2_base_url.rstrip("/"), transport=transport, timeout=60.0
        ) as client:
            import_resp = await client.post(
                "/api/v1/imports/v1-migration", json=api_payload, headers=headers
            )
            import_resp.raise_for_status()
            import_result = import_resp.json()

            verify_resp = await client.get("/api/v1/imports/v1-migration/verify", headers=headers)
            verify_resp.raise_for_status()
            verify_result = verify_resp.json()
    finally:
        if asgi_app is not None:
            await asgi_app.state.engine.dispose()

    manifest = bundle["manifest"]
    if (
        verify_result["movie_count"] != manifest["movie_count"]
        or verify_result["ranking_count"] != manifest["ranking_count"]
        or verify_result["sha256_checksum"] != manifest["sha256_checksum"]
    ):
        raise RuntimeError(
            f"Parity verification failed: manifest={manifest} verify={verify_result}"
        )

    if summary_only:
        return {
            "mode": "apply",
            "source_user": bundle.get("source_user"),
            "manifest": manifest,
            "unresolved_manual_movies": unresolved,
            "import_result": import_result,
            "verify_result": verify_result,
        }
    return {
        "mode": "apply",
        "bundle": bundle,
        "import_result": import_result,
        "verify_result": verify_result,
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Migrate v1 Neon ratings into v2.",
        epilog=(
            "Note: /api/v1/imports/v1-migration* is dormant/archived in production "
            "(omitted from prod router & OpenAPI unless ENABLE_V1_MIGRATION=true)."
        ),
    )
    parser.add_argument("--v1-database-url", default=os.environ.get("V1_DATABASE_URL"))
    parser.add_argument("--bundle", type=Path, default=None)
    parser.add_argument("--email", default=None)
    parser.add_argument("--user-id", default=None)
    parser.add_argument("--tmdb-api-key", default=os.environ.get("TMDB_API_KEY"))
    parser.add_argument("--v2-base-url", default="http://127.0.0.1:8100")
    parser.add_argument("--v2-database-url", default=os.environ.get("V2_DATABASE_URL"))
    parser.add_argument("--owner-id", default=os.environ.get("V2_OWNER_ID"))
    parser.add_argument("--token", default=None)
    parser.add_argument("--save-bundle", type=Path, default=None)
    parser.add_argument("--skip-unresolved", action="store_true")
    parser.add_argument("--summary-only", action="store_true")
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--dry-run", action="store_true")
    mode.add_argument("--apply", action="store_true")
    args = parser.parse_args(argv)

    result = asyncio.run(
        run_migration(
            v1_database_url=args.v1_database_url,
            bundle_path=args.bundle,
            email=args.email,
            user_id=args.user_id,
            tmdb_api_key=args.tmdb_api_key,
            v2_base_url=args.v2_base_url,
            v2_database_url=args.v2_database_url,
            owner_id=args.owner_id,
            token=args.token,
            apply=args.apply,
            skip_unresolved=args.skip_unresolved,
            save_bundle=args.save_bundle,
            summary_only=args.summary_only,
        )
    )
    print(json.dumps(result, indent=2, default=str))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
