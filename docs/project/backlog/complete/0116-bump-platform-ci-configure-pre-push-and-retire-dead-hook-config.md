---
id: '0116'
title: "Bump platform-ci pin, configure repo pre-push hook, and retire dead hook and CI config"
status: Complete
prs: ["#174"]
created: 2026-12-24
persona: Robin
target_bc: core
dependencies:
  - TASK-0115
governing_adrs:
  - ADR-0005
  - ADR-0011
  - ADR-0027
governing_prds:
  - PRD-0007
governing_stories:
  - US-0116
---

# TASK-0116: Bump platform-ci pin, configure repo pre-push hook, and retire dead hook and CI config

## Summary
Every platform-ci reference is pinned to `be25ed6` (Milestone 17). Since then, upstream has shipped fixes this repo needs but doesn't have yet:

- **TASK-0021 (`02ad7a2`)**: the `commit-msg` gate accepts the `spec-ops worktree finish` integration commit that moves its task refined→complete. At `be25ed6` that commit is rejected. Also adds `[tool.platform_ci.hooks] pre_push`.
- **`1745ef1`**: `reusable-deploy-serverless.yml` gains the `alert-email` input that TASK-0118 needs.
- **TASK-0022 (Proposed upstream)**: generated hooks unset inherited `GIT_DIR`/`GIT_INDEX_FILE`/`GIT_WORK_TREE`, so pre-push commands run from a worktree can't touch the real `.git/config` (this happened to identity-service on 2026-12-24). **Wait for it to land in platform-ci and pin that SHA**, not `ca5ec9f`.

Scope:
1. **Pin bump (upstream-first, ADR-0027).** Update `[tool.uv.sources] platform-ci rev`, `uv lock` (needs explicit human lockfile approval, per Security invariant 2), and all 10 `uses: srmccray/platform-ci/...@<sha>` references in `ci.yml`, `deploy.yml`, `canary.yml`, `deploy-pages.yml`, `mutation.yml` and `dependency-audit.yml`.
2. **Repo-specific pre-push.** The default hook runs only `ruff check src tests`, `mypy src` and `pytest`, which is narrower than `specops.toml` `[quality] preflight`. Add `[tool.platform_ci.hooks] pre_push`, for example `["uv lock --check", "uv run ruff check src tests scripts alembic", "uv run ruff format --check src tests scripts alembic", "uv run mypy src scripts", "uv run pytest"]`. Whether to add the `web`/`infra` npm checks is negotiable, trading push latency against coverage. Then run `uv run platform-ci hooks install --repo .` and confirm `hooks --check`.
3. **Retire `.pre-commit-config.yaml`.** The managed `.git/hooks/pre-commit` from `platform-ci hooks install` replaced the pre-commit framework, and `pre-commit` isn't a dependency, so this file never runs. It also pins `ruff-pre-commit` by tag (`v0.17.8`), not by SHA. Delete it. Also correct `docs/how-to/bootstrap-project.md`, which says the managed `pre-commit` hook runs `ruff check`/`ruff format --check`. It doesn't: the hook runs backlog isolation, `uv lock --check` on lockfile changes, `invariants --all`, `supply-chain` and `specops-guard --check-graph`, and ruff runs only at pre-push once item 2 lands.
4. **Dead CI config.** Remove the four `'.github/actions/**'` path filters from `ci.yml` (the directory was deleted in TASK-0109). Fix the `dependabot.yml` header comment, which cites "ADR-0020 / PRD-0007"; ADR-0020 is Local Dev, so it should cite ADR-0011/ADR-0027.

Do **not** run `platform-ci bootstrap --force` here. It would overwrite our customized workflow callers, and its `AGENTS.md` step replaces the `<!-- BEGIN/END CUSTOM INVARIANTS -->` block, which holds this repo's own invariants 4–7 (see TASK-0117).

## Acceptance Criteria
```gherkin
Scenario: All platform-ci references share one post-TASK-0022 SHA
  Given pyproject.toml, uv.lock and every workflow under .github/workflows
  When running uv run platform-ci supply-chain and grepping for srmccray/platform-ci references
  Then exactly one 40-char platform-ci SHA appears and it contains upstream TASK-0021 and TASK-0022

Scenario: Integration commits from spec-ops worktree finish pass the commit-msg hook
  Given a Refined task completed via uv run spec-ops worktree finish TASK-XXXX
  When the integration commit moves the task to backlog/complete/ with SpecOps-Task: TASK-XXXX
  Then the installed commit-msg hook accepts it

Scenario: pre-push mirrors the repo's Python preflight
  Given [tool.platform_ci.hooks] pre_push in pyproject.toml
  When running uv run platform-ci hooks --check --repo .
  Then it reports OK with no drift and .git/hooks/pre-push runs exactly the configured commands
```

## Generative Property Invariants & Mutation Testing Scope
- Invariant: every `srmccray/platform-ci` reference (uv source `rev`, `uv.lock`, workflow `uses:`) carries the same 40-char SHA. `platform-ci supply-chain` (`git_sha_packages`) checks the uv side; the PR grep checks the workflows.
- Invariant: the installed hooks are byte-identical to `platform-ci hooks install` output for this `pyproject.toml` (`hooks --check`).
- Mutation testing: n/a in this repository. Hook rendering is covered by platform-ci's `src/platform_ci/scaffold/hooks.py` mutation scope.

## Definition of Done (Blackbox Frontdoor TDD)
1. `uv lock --check`, `uv run platform-ci invariants --all`, `supply-chain`, `specops-guard --check-graph`, `hooks --check`, `uv run pytest` and `uv run spec-ops health` pass.
2. `! uv export --frozen --no-dev --no-editable --no-emit-workspace | grep -i platform-ci` still holds (zero runtime bloat).
3. CI on the PR passes, including the required `SpecOps Invariant & Health Check`. `deploy.yml` on `main` and the next `canary.yml` succeed on the new reusable-workflow SHA.
