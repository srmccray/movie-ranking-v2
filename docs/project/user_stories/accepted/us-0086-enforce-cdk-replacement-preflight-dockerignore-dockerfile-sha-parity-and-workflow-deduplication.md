---
id: '0086'
title: "Enforce CDK replacement preflight, add .dockerignore, harden Dockerfile SHA parity, and deduplicate workflows"
status: Accepted
created: 2026-12-22
persona: "Robin"
target_bc: "core"
feature: "FEAT-CICD-86"
governing_prd: "PRD-0007"
scenarios:
  - "deploy.yml fails PR preflight if simulate_deploy_iam.py detects destructive CDK resource replacements"
  - ".dockerignore excludes non-runtime assets and supply_chain_invariants.py enforces per-install hashes and identity-client SHA parity"
  - "GitHub workflows share setup-python-uv action, run ruff format --check, and stack.test.ts verifies /healthz routing and IAM parity"
---

# US-0086 — Enforce CDK replacement preflight, add .dockerignore, harden Dockerfile SHA parity, and deduplicate workflows

## Governing PRD
- [`PRD-0007: Guardrails, Preflight and AI Evaluation`](../../product/accepted/prd-0007-guardrails--preflight-and-ai-evaluation.md)

## User Story

**As a** Robin,
**I want** `--fail-on-replacement` enabled in `deploy.yml`, `.dockerignore` added, `supply_chain_invariants.py` checking per-command hashes and `identity-client` git SHA parity, composite `setup-python-uv` workflows, clean config/hook alignment, and complete CDK `stack.test.ts` assertions,
**So that** destructive infra changes or supply-chain drift are mechanically blocked in CI.

## Acceptance Criteria

```gherkin
Scenario: deploy.yml fails PR preflight if simulate_deploy_iam.py detects destructive CDK resource replacements
  Given .github/workflows/deploy.yml preflight job
  When inspecting the simulate_deploy_iam.py invocation
  Then --fail-on-replacement is passed so destructive S3/CloudFront/ECR replacements exit non-zero

Scenario: .dockerignore excludes non-runtime assets and supply_chain_invariants.py enforces per-install hashes and identity-client SHA parity
  Given Dockerfile, pyproject.toml, uv.lock, and .dockerignore
  When running supply_chain_invariants.py and docker context checks
  Then .dockerignore exists matching DOCKER_ASSET_EXCLUDES, every PyPI uv pip install requires --require-hashes, and Dockerfile's identity-client 40-char SHA matches pyproject.toml/uv.lock

Scenario: GitHub workflows share setup-python-uv action, run ruff format --check, and stack.test.ts verifies /healthz routing and IAM parity
  Given .github/actions/setup-python-uv/action.yml, ci.yml, specops.toml, .pre-commit-config.yaml, and infra/tests/stack.test.ts
  When running CI workflow tests, guardrail tests, and CDK stack tests
  Then workflows use the composite action, watch ruff.toml, run ruff format --check, and stack.test.ts asserts /healthz behavior and REQUIRED_DEPLOY_ACTIONS parity
```
