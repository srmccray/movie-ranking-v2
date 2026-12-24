---
id: '0114'
title: "Supersede ADR-0024 and fix stale local-script references in docs"
status: Accepted
created: 2026-12-24
persona: "Dev"
target_bc: "core"
feature: "FEAT-DOCS-114"
governing_prd: "PRD-0006"
scenarios:
  - "Living docs reference only commands that exist"
---

# US-0114 — Supersede ADR-0024 and fix stale local-script references in docs

## Governing PRD
- [`PRD-0006: Local Developer Experience`](../../product/accepted/prd-0006-local-developer-experience.md)

## User Story

**As a** Dev,
**I want** ADRs and how-to/reference docs to name only the `platform-ci` commands that now enforce our guardrails,
**So that** I don't follow a contributing guide or ADR to scripts that no longer exist.

## Acceptance Criteria

```gherkin
Scenario: Living docs reference only commands that exist
  Given the retired scripts ci_invariants.py, supply_chain_invariants.py, build_docs.py, lambda_smoke.py, check_mutation_score.py and scripts/hooks/*
  When searching docs/ outside docs/project/backlog/complete/ and completed-work user stories
  Then no page tells the reader to run a retired script
  And ADR-0024 is Superseded by ADR-0027 in both its frontmatter and adrs/REGISTRY.md
```
