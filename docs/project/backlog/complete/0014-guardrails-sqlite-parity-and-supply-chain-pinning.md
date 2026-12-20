---
id: '0014'
title: "Guardrails, SQLite VARCHAR parity & supply-chain pinning"
status: Complete
prs:
  - "#17"
created: 2026-12-20
persona: Robin
target_bc: core
dependencies:
  - TASK-0001
  - TASK-0009
governing_adrs:
  - ADR-0004
  - ADR-0011
  - ADR-0024
governing_prds:
  - PRD-0007
governing_stories:
  - US-0020
---

# TASK-0014: Guardrails, SQLite VARCHAR parity & supply-chain pinning

## Summary
Close the local SQLite `String(N)` blind spot via a `before_flush` length guard in `tests/conftest.py`, make shallow `/healthz` DB-free, upgrade `Dockerfile` to a multi-stage digest-pinned ARM64 build with `--require-hashes`, pin GitHub Actions (40-char SHAs) and `web/package.json` + `.npmrc` (`ignore-scripts=true`), add `scripts/supply_chain_invariants.py`, `scripts/lambda_smoke.py`, `scripts/smoke_check.py`, `scripts/verify_branch_protection.py`, `scripts/build_docs.py`, `.github/dependabot.yml`, local git hooks, and PR-time ARM64 container smoke + Trivy `CRITICAL` scan + `cdk synth`.

## Mutation & Property Scope
`tests/test_guardrail_scripts.py`, `tests/test_core_properties.py`, and `src/catalog/domain.py` in `[tool.mutmut]`.

## Definition of Done
1. Local SQLite tests raise `ValueError` immediately if any `String(N)` column value exceeds `N` characters.
2. `ci_invariants.py --all` verifies SHA-pinned Actions, digest-pinned containers, exact npm pins + `.npmrc`, registry completeness, and acyclic BCs.
3. PR CI builds and smoke-invokes the ARM64 Lambda container image and scans it with Trivy (`CRITICAL`, `--ignore-unfixed`).
