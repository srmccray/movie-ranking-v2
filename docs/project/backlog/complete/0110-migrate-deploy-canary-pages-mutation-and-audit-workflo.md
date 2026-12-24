---
id: '0110'
title: "Migrate deploy, canary, pages, mutation, and dependency-audit workflows to platform-ci"
status: Complete
prs: ["#164"]
created: 2026-12-23
persona: Sam
target_bc: infra
dependencies:
  - TASK-0109
governing_adrs:
  - ADR-0021
  - ADR-0022
  - ADR-0024
  - ADR-0026
  - ADR-0027
governing_prds:
  - PRD-0008
governing_stories:
  - US-0110
---

# TASK-0110: Migrate deploy, canary, pages, mutation, and dependency-audit workflows to platform-ci

## Summary
Replace duplicated deployment, canary, docs, and mutation workflows in `.github/workflows/` with thin SHA-pinned callers to `srmccray/platform-ci` (`be25ed6e168eb668d8fd13c7ffd61c9ea1b5992d`) and retire the remaining extracted scripts (`<400` lines/file):

1. **Thin Reusable Workflow Callers (`.github/workflows/`)**:
   - Migrate `deploy.yml`, `canary.yml`, `deploy-pages.yml`, and `mutation.yml` to call `srmccray/platform-ci/.github/workflows/reusable-*.yml@<sha>`, preserving all path filters, concurrency groups, AWS OIDC secrets, and `daily-hour` canary DB probing.
   - Add `dependency-audit.yml` calling `reusable-dependency-audit.yml@<sha>`.
2. **Retire Extracted Scripts & Local Action**:
   - Remove `.github/actions/setup-python-uv` and `scripts/{simulate_deploy_iam,smoke_check,build_docs,check_mutation_score}.py` (keeping `scripts/bootstrap_ssm.py` and `scripts/register_oidc_client.py`).
   - Update `tests/test_cicd_workflows.py`, `tests/test_deploy_scripts.py`, `tests/test_guardrail_scripts.py`, `AGENTS.md`, `GEMINI.md`, `README.md`, and stale `docs/` references.
3. **Live Production Cutover Verification**:
   - Verify AWS preflight (`pr-aws-preflight`), post-merge live `deploy.yml` + `canary.yml` runs on `main`, and `uv run platform-ci smoke-check --base-url https://movies.stephenmccray.com --check-db`.

## Generative Property Invariants & Mutation Testing Scope
BDD workflow tests (`test_cicd_workflows.py`), `platform_ci.smoke_check` mock-transport tests, and live HTTPS smoke checks verify observable behavior through public frontdoors.

## Definition of Done
1. All workflows delegate to SHA-pinned `srmccray/platform-ci` reusable workflows with zero retired local CI scripts remaining.
2. Live `deploy.yml`, `canary.yml`, and `https://movies.stephenmccray.com` `/healthz?check_db=true` pass cleanly.
