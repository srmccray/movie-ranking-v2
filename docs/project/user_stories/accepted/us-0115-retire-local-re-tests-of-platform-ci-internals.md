---
id: '0115'
title: "Retire local re-tests of platform-ci internals and keep repo-compliance tests"
status: Accepted
created: 2026-12-24
persona: "Robin"
target_bc: "core"
feature: "FEAT-CI-115"
governing_prd: "PRD-0007"
scenarios:
  - "Repo tests exercise platform-ci only through its CLI frontdoor"
  - "Service-owned script tests are preserved"
---

# US-0115 — Retire local re-tests of platform-ci internals and keep repo-compliance tests

## Governing PRD
- [`PRD-0007: Guardrails, Preflight and AI Evaluation`](../../product/accepted/prd-0007-guardrails--preflight-and-ai-evaluation.md)

## User Story

**As a** Robin,
**I want** this repo's tests to check that *this repository* passes the shared guardrails through the `platform-ci` CLI, and to leave unit-testing `platform-ci` itself to platform-ci,
**So that** bumping the platform-ci SHA doesn't break on upstream refactors, and agents aren't misled into treating upstream internals as our contract.

## Acceptance Criteria

```gherkin
Scenario: Repo tests exercise platform-ci only through its CLI frontdoor
  Given the tests directory
  When searching for imports from platform_ci other than platform_ci.cli.main
  Then none are found
  And the remaining guardrail tests assert that this repository passes invariants, supply-chain and specops-guard --check-graph via CLI exit codes

Scenario: Service-owned script tests are preserved
  Given scripts/bootstrap_ssm.py and scripts/register_oidc_client.py
  When running uv run pytest tests/test_deploy_scripts.py
  Then their redaction, SecureString and redirect-URI tests still pass
```
