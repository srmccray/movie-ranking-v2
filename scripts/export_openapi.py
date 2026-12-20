"""Export deterministic FastAPI OpenAPI schema and verify zero drift against web/openapi.json."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

_REPO_ROOT = Path(__file__).resolve().parent.parent
_SRC_DIR = _REPO_ROOT / "src"
if str(_SRC_DIR) not in sys.path:
    sys.path.insert(0, str(_SRC_DIR))

from composition.app import create_app  # noqa: E402
from core.config import Settings  # noqa: E402


def render_openapi_json() -> str:
    """Build deterministic JSON representation of the FastAPI OpenAPI schema."""
    settings = Settings(
        app_env="test",
        database_url="sqlite+aiosqlite:///:memory:",
        identity_issuer="https://auth.stephenmccray.com",
        identity_client_id="movie-ranking-web",
        tmdb_mode="fake",
    )
    app = create_app(settings)
    schema = app.openapi()
    return json.dumps(schema, indent=2, sort_keys=True) + "\n"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Export or check web/openapi.json.")
    parser.add_argument(
        "--out",
        default=str(_REPO_ROOT / "web" / "openapi.json"),
        help="Target OpenAPI JSON path.",
    )
    parser.add_argument(
        "--check",
        action="store_true",
        help="Fail if target file differs from generated OpenAPI schema.",
    )
    args = parser.parse_args(argv)
    target = Path(args.out)
    rendered = render_openapi_json()

    if args.check:
        if not target.is_file():
            print(f"Missing OpenAPI snapshot at {target}", file=sys.stderr)
            return 1
        current = target.read_text(encoding="utf-8")
        if current != rendered:
            print(
                f"OpenAPI schema drift detected in {target}. Run scripts/export_openapi.py.",
                file=sys.stderr,
            )
            return 1
        print(f"OpenAPI schema is up to date ({target}).")
        return 0

    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(rendered, encoding="utf-8")
    print(f"Wrote OpenAPI schema to {target}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
