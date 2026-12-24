---
id: ADR-0027
title: "Adopt SHA-Pinned platform-ci Toolkit and Reusable Workflows"
status: Accepted
supersedes: ADR-0024
domain: "CI/CD & Supply Chain"
date: '2026-12-23'
---

# ADR-0027: Adopt SHA-Pinned platform-ci Toolkit and Reusable Workflows

## Status
Accepted

## Context
`movie-ranking-v2` previously maintained local copies of CI invariant checkers, supply-chain validators, SpecOps graph/PR guards, mutation threshold gates, branch-protection verifiers, Diataxis static docs builders, HTTP smoke probes, Lambda container smoke runners, and full GitHub Actions workflow definitions alongside `identity-service` (`ADR-0024`). Duplicating this shared CI platform across repositories creates drift, increases maintenance overhead, and slows onboarding of new polyrepo services.

## Decision
1. **Dev-Only Pure-Stdlib `platform-ci` CLI Pinning**: Add `platform-ci` (from `srmccray/platform-ci`) exclusively to `[dependency-groups] dev` and pin it in `[tool.uv.sources]` by an immutable 40-character commit `rev` (`ADR-0011`). Because `platform-ci` is never added to `[project].dependencies`, `uv export --frozen --no-dev --no-editable` and the production Lambda container image remain 100% free of CI tooling.
2. **Configuration-Driven Invariants in `pyproject.toml`**: Declare repository-specific DDD bounded contexts, dependency DAG rules, CSS style limits, Node workspace paths, Git SHA package parity targets (`identity-client`, `platform-ci`), AWS deploy coordinates, and GitHub branch-protection requirements under `[tool.platform_ci.*]`.
3. **SHA-Pinned Composite Actions & Reusable Workflows**: Migrate `ci.yml` to `platform-ci` composite actions (`setup-toolchain`, `verify-cdk`, `verify-lambda-container`) and `platform-ci` CLI gates while preserving `"SpecOps Invariant & Health Check"`. Migrate `deploy.yml`, `canary.yml`, `deploy-pages.yml`, `mutation.yml`, and `dependency-audit.yml` to thin callers of `srmccray/platform-ci/.github/workflows/reusable-*.yml@<40-char-sha>`.
4. **Git Hooks via `platform-ci hooks install`**: Replace hand-maintained `scripts/hooks/*` and `scripts/install_hooks.sh` with `uv run platform-ci hooks install --repo .` while keeping `.pre-commit-config.yaml` wired to `uv run platform-ci`. *Amended by TASK-0116:* the managed hooks are the only hook system. `.pre-commit-config.yaml` (never installed, and tag-pinned) is retired, and `pre-push` is configured through `[tool.platform_ci.hooks] pre_push`.

## Consequences
- Eliminates duplicated CI/CD guardrail scripts and workflow boilerplate across polyrepo services while keeping runtime Lambda bundles lean.
- Preserves strict 40-char commit SHA pinning and explicit upstream-first upgrades.
