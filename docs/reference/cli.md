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
- `uv run python scripts/export_openapi.py --check`: Fails non-zero on OpenAPI schema drift (enforced in CI by the `frontend-e2e` job alongside `npm --prefix web run generate:api` + `git diff --exit-code web/src/api/schema.generated.ts`).

## `scripts/export_v1_ratings.py` & `scripts/migrate_v1_to_v2.py`
- `uv run python scripts/export_v1_ratings.py --database-url "$V1_DATABASE_URL" [--email you@example.com] --out v1-export.json`: Read-only exporter auto-selecting the sole v1 user (when `--email` is omitted) and producing a versioned JSON bundle + SHA-256 checksum manifest.
- `uv run python scripts/migrate_v1_to_v2.py --v1-database-url "$V1_DATABASE_URL" [--tmdb-api-key "$TMDB_API_KEY"] --dry-run`: Previews the sole v1 user's movies/rankings, resolves or flags manual `tmdb_id IS NULL` rows, and prints the SHA-256 manifest checksum.
- `uv run python scripts/migrate_v1_to_v2.py --v1-database-url "$V1_DATABASE_URL" --v2-base-url https://movies.stephenmccray.com --token "$ACCESS_TOKEN" --apply`: Uploads the bundle (re-pulling fresh TMDB stats & credits) and verifies count + SHA-256 parity.
- `V1_DATABASE_URL=... V2_DATABASE_URL=... V2_OWNER_ID=... TMDB_API_KEY=... uv run python scripts/migrate_v1_to_v2.py --email you@example.com --summary-only --apply`: Executes the frontdoor migration directly against the target database via in-process ASGI `LocalIssuer` without printing raw movie payloads or secrets.

## `scripts/bootstrap_ssm.py` & `scripts/register_oidc_client.py`
- `uv run python scripts/bootstrap_ssm.py [--copy-tmdb-key-from-ssm /movie-ranking/prod/TMDB_API_KEY] [--dry-run|--apply]`: Redacts secret values and writes `/movie-ranking-v2/prod/*` `SecureString` parameters.
- `uv run python scripts/register_oidc_client.py [--admin-key-ssm /identity-service/prod/ADMIN_API_KEY] [--dry-run|--apply]`: Idempotently registers `https://movies.stephenmccray.com/api/v1/auth/callback` on `movie-ranking-web` in `identity-service` (`--replace-redirect-uris` prunes retired callbacks).

## `platform-ci` CLI (`uv run platform-ci ...`)
- `uv run platform-ci aws-preflight [--role-arn "$AWS_DEPLOY_ROLE_ARN"] [--check-diff-file /tmp/cdk-diff.txt] [--fail-on-replacement]`: Checks PR `cdk diff` output for destructive replacements and simulates required IAM actions.
- `uv run platform-ci smoke-check --base-url https://movies.stephenmccray.com [--check-db] [--retries 5]`: Probes `/healthz?check_db=true` (or `/healthz` to keep Neon scaled to zero) and `/` SPA HTML.
- `uv run platform-ci lambda-smoke --handler-module lambda_handler:handler --default-test-env`: Verifies `lambda_handler.handler` returns HTTP `200` for `/healthz`.
- `uv run platform-ci build-docs --docs-dir docs --out site --site-title "Movie Ranking v2" --openapi-file web/openapi.json`: Renders the static Diataxis documentation site and OpenAPI reference.
- `uv run platform-ci branch-protection [--apply]`: Audits or enforces GitHub `main` branch protection rules.
- `uv run platform-ci invariants --all`: Enforces `<500` line limits (`>=400` warn/fail), pure-domain AST import isolation (`[tool.mutmut] only_mutate`), DAG, unique frontmatter IDs, `PRIORITY.md` sync, CSS custom properties, Markdown links, and secret scanning.
- `uv run platform-ci supply-chain`: Enforces 40-char SHA pinning on GitHub Actions & composite actions, `@sha256:` Docker digests, per-command `--require-hashes` + `identity-client` / `platform-ci` 40-char SHA parity, exact npm pins, zero `uvx` calls, and zero external CDN assets.
- `uv run platform-ci specops-guard [--check-graph|--verify-commit-msg <file>|--verify-pr]`: Blocks non-`docs/` commits and PRs unless they cite an active `Refined` task in `docs/project/backlog/refined/`.
- `uv run platform-ci hooks install --repo .` / `uv run platform-ci hooks --check --repo .`: Installs, or checks for drift, the managed git `pre-commit`, `commit-msg`, and `pre-push` hooks. `pre-push` runs `[tool.platform_ci.hooks] pre_push` from `pyproject.toml`.
- `uv run platform-ci mutation-gate --results-file /tmp/mutmut-results.txt --min-score 80 --require-mutants`: Enforces the `>=80%` core domain `mutmut` kill threshold.

## `spec-ops` CLI (`uv run spec-ops ...`)
The SpecOps commands this repository's agents and contributors use (the full CLI is documented in the spec-ops project):
- `uv run spec-ops health`: Checks file length limits (`<500` lines, warns at `>=400`), superseded-ADR citations, the refined buffer, and `PRIORITY.md` sync.
- `uv run spec-ops worktree start TASK-XXXX`: Creates `.worktrees/task-XXXX` on `feat/TASK-XXXX` for a Refined task.
- `uv run spec-ops worktree finish --task-id TASK-XXXX`: Verifies preflight, merges into `main` under `MERGE_LOCK`, moves the task to `complete/`, and removes the worktree. The managed `commit-msg` hook accepts this integration commit.
- `uv run spec-ops curate`: JIT backlog refinement toward the refined-buffer target.
- `uv run spec-ops worker`: Runs the next ready task with the agent in `specops.toml` `[execution] agent_command` (Antigravity by default).
- `uv run spec-ops docs check`: Lists public `spec-ops` commands not documented under `docs/`. Most of the spec-ops CLI is intentionally documented upstream, so this report is informational here.
