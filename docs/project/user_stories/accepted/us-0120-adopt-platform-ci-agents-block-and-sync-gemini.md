---
id: '0120'
title: "Adopt the platform-ci AGENTS.md block and sync GEMINI.md and the operating manual"
status: Accepted
created: 2026-12-24
persona: "Robin"
target_bc: "core"
feature: "FEAT-CI-120"
governing_prd: "PRD-0007"
scenarios:
  - "AGENTS.md carries the upstream platform-ci block with no bootstrap drift"
  - "Every agent entry point states the same upstream rules and bootstrap guidance"
---

# US-0120 — Adopt the platform-ci AGENTS.md block and sync GEMINI.md and the operating manual

## Governing PRD
- [`PRD-0007: Guardrails, Preflight and AI Evaluation`](../../product/accepted/prd-0007-guardrails--preflight-and-ai-evaluation.md)

## User Story

**As a** Robin,
**I want** AGENTS.md to carry platform-ci's managed rules exactly as `bootstrap` generates them, with GEMINI.md and the operating manual saying the same thing,
**So that** `bootstrap --check` stays quiet, and Claude and Antigravity agents follow one set of upstream rules.

## Acceptance Criteria

```gherkin
Scenario: AGENTS.md carries the upstream platform-ci block with no bootstrap drift
  Given AGENTS.md at platform-ci 6c37191d2ca2713d7c76039082b2ca6077a15c7a
  When running uv run platform-ci bootstrap --dir . --ci-sha 6c37191d2ca2713d7c76039082b2ca6077a15c7a --service-name movie-ranking-v2 --stack-name MovieRankingV2Stack --check
  Then AGENTS.md is not listed as drifted
  And the CUSTOM INVARIANTS block still contains this repo's invariants 4-9

Scenario: Every agent entry point states the same upstream rules and bootstrap guidance
  Given AGENTS.md, docs/operating-manual.md and GEMINI.md
  When comparing their invariants
  Then docs/operating-manual.md matches AGENTS.md below the title
  And GEMINI.md states platform-ci ADR-0013, ADR-0014 and ADR-0015 and the same bootstrap guidance as AGENTS.md
```
