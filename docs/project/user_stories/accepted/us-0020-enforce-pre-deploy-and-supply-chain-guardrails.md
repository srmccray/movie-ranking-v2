---
id: '0020'
title: "Enforce pre-deploy and supply-chain guardrails"
status: Accepted
created: 2026-12-20
persona: "Robin"
target_bc: "core"
feature: "FEAT-CORE-20"
governing_prd: "PRD-0007"
scenarios:
  - "Local SQLite tests fail immediately on VARCHAR length overflow"
  - "PR CI builds and smoke-invokes the digest-pinned ARM64 Lambda container"
  - "Supply-chain and branch protection invariants block unpinned dependencies"
---

# US-0020 — Enforce pre-deploy and supply-chain guardrails

## Governing PRD
- [`PRD-0007: Guardrails, Preflight and AI Evaluation`](../../product/accepted/prd-0007-guardrails--preflight-and-ai-evaluation.md)

## User Story

**As a** Robin,
**I want** local SQLite VARCHAR parity, PR-time ARM64 container smoke + Trivy CVE scanning, SHA/digest pinning invariants, local git hooks, and main branch protection,
**So that** PostgreSQL, container, CDK, or supply-chain regressions never reach main.

## Acceptance Criteria

```gherkin
Scenario: Local SQLite tests fail immediately on VARCHAR length overflow
  Given a test persists a string longer than a SQLAlchemy String(N) column limit
  When the session flushes under SQLite
  Then the flush raises a ValueError before changes ever reach PostgreSQL CI
```

```gherkin
Scenario: PR CI builds and smoke-invokes the digest-pinned ARM64 Lambda container
  Given a pull request targeting main
  When CI runs
  Then it builds the multi-stage ARM64 Dockerfile with --require-hashes, smoke-invokes lambda_handler, and scans for fixable CRITICAL CVEs
```

```gherkin
Scenario: Supply-chain and branch protection invariants block unpinned dependencies
  Given ci_invariants.py and verify_branch_protection.py run
  When any GitHub Action, Docker image, or npm dependency lacks immutable pinning or main lacks required checks
  Then the invariant check fails non-zero
```
