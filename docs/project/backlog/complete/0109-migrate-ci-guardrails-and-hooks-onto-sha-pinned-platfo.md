---
id: '0109'
title: "Migrate CI guardrails, git hooks, and ci.yml onto SHA-pinned platform-ci"
status: Complete
prs: ["#163"]
created: 2026-12-23
persona: Robin
target_bc: core
dependencies: []
governing_adrs:
  - ADR-0023
  - ADR-0024
  - ADR-0025
  - ADR-0027
governing_prds:
  - PRD-0007
governing_stories:
  - US-0109
---

# TASK-0109: Migrate CI guardrails, git hooks, and ci.yml onto SHA-pinned platform-ci

## Summary
Adopt `srmccray/platform-ci` (`be25ed6e168eb668d8fd13c7ffd61c9ea1b5992d`) as a dev-only dependency in `movie-ranking-v2` and switch `ci.yml`, git hooks, and guardrail tests to `platform-ci` public frontdoors (`<400` lines/file):

1. **Dev-Only SHA Pinning & `[tool.platform_ci.*]` Config (`pyproject.toml`, `uv.lock`)**:
   - Add `"platform-ci"` only to `[dependency-groups] dev` with `[tool.uv.sources]` 40-char SHA `rev`.
   - Configure `[tool.platform_ci.invariants]`, `[tool.platform_ci.supply_chain]`, `[tool.platform_ci.aws]`, and `[tool.platform_ci.branch_protection]`.
   - Verify `uv export --frozen --no-dev --no-editable` excludes `platform-ci`.
2. **CI Workflow & Hooks Cutover (`.github/workflows/ci.yml`, `specops.toml`, `.pre-commit-config.yaml`)**:
   - Switch `ci.yml` to `srmccray/platform-ci/actions/{setup-toolchain,verify-cdk,verify-lambda-container}@<sha>` and `uv run platform-ci {invariants --all,supply-chain,specops-guard}`, preserving `"SpecOps Invariant & Health Check"`, ARM64 runners, Playwright cache, and `npm` caching.
   - Install shared git hooks via `uv run platform-ci hooks install --repo .`.
   - Retire `scripts/{ci_invariants,supply_chain_invariants,specops_guard,verify_branch_protection,lambda_smoke}.py`, `scripts/install_hooks.sh`, and `scripts/hooks/*`.
   - Update `tests/{test_ci_css_invariants,test_specops_guard,test_mutation_gate,test_guardrail_scripts,test_cicd_workflows}.py` to test via `platform_ci.*` public frontdoors.

## Generative Property Invariants & Mutation Testing Scope
Blackbox frontdoor tests verify `platform_ci` CLI/config parity and workflow structure; no `src/` domain modules are altered in this task.

## Definition of Done
1. `platform-ci` is pinned by 40-char SHA in dev-only dependencies and absent from `--no-dev` exports.
2. `ci.yml`, hooks, and tests pass all preflight checks (`ruff`, `mypy`, `pytest`, `platform-ci` gates, `web`, `infra`, `spec-ops health`) and CI on GitHub.
