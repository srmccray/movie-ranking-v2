---
title: CLI & Automation Scripts Reference
diataxis_type: reference
---

# CLI & Automation Scripts Reference

## `scripts/dev.py` & `scripts/e2e_harness.py`
Local developer experience CLI (`--port` defaults to `8100`, non-conflicting with `identity-service` on `8000` and Vite on `5173`):
- `uv run python scripts/dev.py doctor --json`: Emits readiness status for Python `>=3.13`, `uv`, `docker`, `node`, sibling `../identity-service`, and ports `8100`/`5173`/`8000`.
- `uv run python scripts/dev.py up [--db postgres|sqlite] [--port 8100] [--offline]`: Runs Alembic `upgrade head` and boots Uvicorn with hot reload.
- `uv run python scripts/e2e_harness.py`: Boots an ephemeral SQLite-migrated FastAPI API (`:8100`) alongside a local mock OIDC server (`:8101`) for Playwright BDD & Axe E2E runs.

## `scripts/export_openapi.py`
- `uv run python scripts/export_openapi.py`: Exports deterministic FastAPI OpenAPI JSON to `web/openapi.json`.
- `uv run python scripts/export_openapi.py --check`: Fails non-zero on OpenAPI schema drift (enforced locally in `ci_invariants.py --all` and in CI alongside `npm --prefix web run generate:api`).

## `scripts/export_v1_ratings.py` & `scripts/migrate_v1_to_v2.py`
- `uv run python scripts/export_v1_ratings.py --database-url "$V1_DATABASE_URL" [--email you@example.com] --out v1-export.json`: Read-only exporter auto-selecting the sole v1 user (when `--email` is omitted) and producing a versioned JSON bundle + SHA-256 checksum manifest.
- `uv run python scripts/migrate_v1_to_v2.py --v1-database-url "$V1_DATABASE_URL" [--tmdb-api-key "$TMDB_API_KEY"] --dry-run`: Previews the sole v1 user's movies/rankings, resolves or flags manual `tmdb_id IS NULL` rows, and prints the SHA-256 manifest checksum.
- `uv run python scripts/migrate_v1_to_v2.py --v1-database-url "$V1_DATABASE_URL" --v2-base-url https://movies.stephenmccray.com --token "$ACCESS_TOKEN" --apply`: Uploads the bundle (re-pulling fresh TMDB stats & credits) and verifies count + SHA-256 parity.
- `V1_DATABASE_URL=... V2_DATABASE_URL=... V2_OWNER_ID=... TMDB_API_KEY=... uv run python scripts/migrate_v1_to_v2.py --email you@example.com --summary-only --apply`: Executes the frontdoor migration directly against the target database via in-process ASGI `LocalIssuer` without printing raw movie payloads or secrets.

## `scripts/bootstrap_ssm.py`, `scripts/register_oidc_client.py` & `scripts/simulate_deploy_iam.py`
- `uv run python scripts/bootstrap_ssm.py [--copy-tmdb-key-from-ssm /movie-ranking/prod/TMDB_API_KEY] [--dry-run|--apply]`: Redacts secret values and writes `/movie-ranking-v2/prod/*` `SecureString` parameters.
- `uv run python scripts/register_oidc_client.py [--admin-key-ssm /identity-service/prod/ADMIN_API_KEY] [--dry-run|--apply]`: Idempotently registers `https://movies.stephenmccray.com/api/v1/auth/callback` on `movie-ranking-web` in `identity-service` (`--replace-redirect-uris` prunes retired callbacks).
- `uv run python scripts/simulate_deploy_iam.py [--role-arn "$AWS_DEPLOY_ROLE_ARN"] [--check-diff-file /tmp/cdk-diff.txt] [--fail-on-replacement]`: Checks PR `cdk diff` output for destructive replacements and simulates required IAM actions.

## `scripts/smoke_check.py`, `scripts/lambda_smoke.py`, `scripts/build_docs.py` & `scripts/verify_branch_protection.py`
- `uv run python scripts/smoke_check.py --base-url https://movies.stephenmccray.com [--no-check-db] [--retries 5]`: Probes `/healthz?check_db=true` (or `/healthz` with `--no-check-db` to keep Neon scaled to zero) and `/` SPA HTML.
- `uv run python scripts/lambda_smoke.py`: Runs inside the built ARM64 Lambda container image in CI/deploy to verify `lambda_handler.handler` returns HTTP `200` for `/healthz`.
- `uv run python scripts/build_docs.py --out site [--base-url /movie-ranking-v2/]`: Renders the static Diataxis documentation site (GFM tables, lists, categorized sidebar) and OpenAPI reference.
- `uv run python scripts/verify_branch_protection.py [--check|--apply]`: Audits or enforces GitHub `main` branch protection rules.

## `scripts/ci_invariants.py`, `scripts/supply_chain_invariants.py`, `scripts/specops_guard.py` & `scripts/install_hooks.sh`
- `uv run python scripts/ci_invariants.py --all`: Enforces `<500` line limits (`>=400` fail), synchronized pure-domain AST import isolation (`[tool.mutmut] only_mutate`), DAG, unique frontmatter IDs, `PRIORITY.md` sync, CSS custom properties, OpenAPI drift, SpecOps relational graph integrity, relative Markdown links, secret scanning across all roots, and supply-chain pinning.
- `scripts/supply_chain_invariants.py`: Enforces 40-char SHA pinning on GitHub Actions & composite actions, `@sha256:` Docker digests, per-command `--require-hashes` + `identity-client` 40-char SHA parity across `Dockerfile`/`pyproject.toml`/`uv.lock`, exact npm pins, zero `uvx` calls, and zero external CDN assets.
- `uv run python scripts/specops_guard.py [--check-graph|--verify-commit-msg <file>|--verify-pr]`: Blocks non-`docs/` commits and PRs unless they cite an active `Refined` task in `docs/project/backlog/refined/`.
- `./scripts/install_hooks.sh`: Installs managed git `pre-commit` (`ruff`, `ruff format --check`, `ci_invariants.py --all`) and `commit-msg` (`SpecOps-Task:` trailer enforcement) hooks.

## `scripts/check_mutation_score.py`
- `uv run python scripts/check_mutation_score.py --results-file /tmp/mutmut-results.txt --min-score 80 --require-mutants`: Enforces the `>=80%` core domain `mutmut` kill threshold (counting `suspicious` mutants as un-killed in `total_scored`).
