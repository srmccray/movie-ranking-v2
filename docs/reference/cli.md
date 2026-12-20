---
title: CLI & Automation Scripts Reference
diataxis_type: reference
---

# CLI & Automation Scripts Reference

## `scripts/dev.py`
Local developer experience CLI (`--port` defaults to `8100`, non-conflicting with `identity-service` on `8000` and Vite on `5173`):
- `uv run python scripts/dev.py doctor --json`: Emits readiness status for Python `>=3.13`, `uv`, `docker`, `node`, sibling `../identity-service`, and ports `8100`/`5173`/`8000`.
- `uv run python scripts/dev.py up [--db postgres|sqlite] [--port 8100] [--offline]`: Runs Alembic `upgrade head` and boots Uvicorn with hot reload.

## `scripts/export_openapi.py`
- `uv run python scripts/export_openapi.py`: Exports deterministic FastAPI OpenAPI JSON to `web/openapi.json`.
- `uv run python scripts/export_openapi.py --check`: Fails non-zero on OpenAPI schema drift (enforced in CI alongside `npm --prefix web run generate:api`).

## `scripts/export_v1_ratings.py` & `scripts/migrate_v1_to_v2.py`
- `uv run python scripts/export_v1_ratings.py --database-url "$V1_DATABASE_URL" [--email you@example.com] --out v1-export.json`: Read-only exporter auto-selecting the sole v1 user (when `--email` is omitted) and producing a versioned JSON bundle + SHA-256 checksum manifest.
- `uv run python scripts/migrate_v1_to_v2.py --v1-database-url "$V1_DATABASE_URL" [--tmdb-api-key "$TMDB_API_KEY"] --dry-run`: Previews the sole v1 user's movies/rankings, resolves or flags manual `tmdb_id IS NULL` rows, and prints the SHA-256 manifest checksum.
- `uv run python scripts/migrate_v1_to_v2.py --v1-database-url "$V1_DATABASE_URL" --v2-base-url https://movies.stephenmccray.com --token "$ACCESS_TOKEN" --apply`: Uploads the bundle (re-pulling fresh TMDB stats & credits) and verifies count + SHA-256 parity.

## `scripts/ci_invariants.py`
- `uv run python scripts/ci_invariants.py --all`: Enforces `<500` line limits (`>=400` fail), pure-domain AST import isolation (`src/*/domain.py`, `src/core/owner.py`, `src/core/pkce.py`), unique frontmatter IDs, `PRIORITY.md` sync, relative Markdown links, and secret pattern scanning.

## `scripts/check_mutation_score.py`
- `uv run python scripts/check_mutation_score.py --results-file /tmp/mutmut-results.txt --min-score 80 --require-mutants`: Enforces the `>=80%` core domain `mutmut` kill threshold.
