---
id: '0086'
title: "Harden CI/CD (--fail-on-replacement), add .dockerignore, enforce Dockerfile hash/SHA parity, and expand CDK stack.test.ts"
status: Complete
prs: ["#134"]
created: 2026-12-22
persona: Robin
target_bc: core
dependencies:
  - TASK-0085
governing_adrs:
  - ADR-0004
  - ADR-0011
  - ADR-0019
  - ADR-0024
governing_prds:
  - PRD-0007
governing_stories:
  - US-0086
---

# TASK-0086: Harden CI/CD (--fail-on-replacement), add .dockerignore, enforce Dockerfile hash/SHA parity, and expand CDK stack.test.ts

## Summary
1. **Fix Preflight Replacement Gate & `.dockerignore`**: Pass `--fail-on-replacement` to `simulate_deploy_iam.py` in `.github/workflows/deploy.yml`; add `.dockerignore` aligned with `DOCKER_ASSET_EXCLUDES`.
2. **Supply-Chain & Hook Hardening**: Tighten `scripts/supply_chain_invariants.py` to enforce `--require-hashes` per PyPI `uv pip install` command and cross-verify 40-char `identity-client` git SHA parity across `Dockerfile`, `pyproject.toml`, and `uv.lock`; align `.pre-commit-config.yaml`, `scripts/hooks/pre-commit` (`sh -n`), and stale Day-0 placeholders in `specops.toml` / `.specops-scaffold.json`.
3. **Workflow & CDK Test Parity**: Extract `.github/actions/setup-python-uv/action.yml` across 7 workflow jobs, add `ruff.toml` path trigger & `uv run ruff format --check`, and assert `/healthz` CloudFront cache-behavior + `REQUIRED_DEPLOY_ACTIONS` IAM parity in `infra/tests/stack.test.ts`.

## Definition of Done
1. `test_cicd_workflows.py`, `test_guardrail_scripts.py`, `test_deploy_scripts.py`, `supply_chain_invariants.py`, and `infra` CDK tests all pass cleanly.
