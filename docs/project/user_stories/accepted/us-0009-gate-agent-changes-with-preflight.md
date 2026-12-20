---
id: '0009'
title: "Gate agent changes with preflight"
status: Accepted
created: 2026-12-20
persona: "Robin"
target_bc: "core"
feature: "FEAT-CORE-09"
governing_prd: "PRD-0007"
scenarios:
  - "Failing preflight blocks merge"
  - "Every story traces to a PRD"
---

# US-0009 — Gate agent changes with preflight

## Governing PRD
- [`PRD-0007: Guardrails, Preflight and AI Evaluation`](../../product/accepted/prd-0007-guardrails--preflight-and-ai-evaluation.md)

## User Story

**As a** Robin,
**I want** to "Gate agent changes with preflight",
**So that** the core context delivers the PRD outcome through its public frontdoor.

## Acceptance Criteria

```gherkin
Scenario: Failing preflight blocks merge
  Given a change that violates lint, types or file-length
  When preflight runs
  Then it exits non-zero and the change cannot merge
```

```gherkin
Scenario: Every story traces to a PRD
  Given the repository specs
  When I run spec-ops trace
  Then no story or PRD is orphaned
```
