---
id: '0024'
title: "Enforce active refined SpecOps task on code PRs"
status: Accepted
created: 2026-12-21
persona: "Robin"
target_bc: "core"
feature: "FEAT-CORE-24"
governing_prd: "PRD-0007"
scenarios:
  - "Non-docs commit or PR without an active refined SpecOps-Task is rejected"
  - "Non-docs commit or PR citing an active refined task passes alongside docs-only curation PRs"
---

# US-0024 — Enforce active refined SpecOps task on code PRs

## Governing PRD
- [`PRD-0007: Guardrails, Preflight and AI Evaluation`](../../product/accepted/prd-0007-guardrails--preflight-and-ai-evaluation.md)

## User Story

**As a** Robin,
**I want** local git hooks and CI to block non-docs commits and PRs unless they cite an active `Refined` task in `docs/project/backlog/refined/`,
**So that** no engineering change can bypass SpecOps curation or reuse already-completed task IDs.

## Acceptance Criteria

```gherkin
Scenario: Non-docs commit or PR without an active refined SpecOps-Task is rejected
  Given staged or PR changes touch files outside docs/
  When the commit message lacks a SpecOps-Task trailer or cites a Complete, Proposed, or missing task
  Then scripts/specops_guard.py exits non-zero with an actionable SpecOps lifecycle error
```

```gherkin
Scenario: Non-docs commit or PR citing an active refined task passes alongside docs-only curation PRs
  Given either a non-docs change cites a task present in docs/project/backlog/refined/ or all changed files are under docs/
  When scripts/specops_guard.py evaluates the commit or PR and SpecOps graph
  Then verification passes cleanly with zero orphan SpecOps artifacts
```
