---
id: '0011'
title: "Playwright E2E BDD & WCAG AA accessibility suite"
status: Complete
prs:
  - "#9"
created: 2026-12-20
persona: Robin
target_bc: web
dependencies:
  - TASK-0010
governing_adrs:
  - ADR-0006
  - ADR-0022
governing_prds:
  - PRD-0007
  - PRD-0009
governing_stories:
  - US-0001
  - US-0003
  - US-0011
  - US-0012
---

# TASK-0011: Playwright E2E BDD & WCAG AA accessibility suite

## Summary
Add Playwright end-to-end BDD and `@axe-core/playwright` WCAG AA accessibility tests running against the real Vite + FastAPI + Postgres local stack (with `LocalIssuer` test token / Cookie BFF flow and fake TMDB).

## Mutation & Property Scope
End-to-end browser verification in `web/tests/`.

## Definition of Done
1. All primary routes (home/library, quick-add, analytics, import) pass `@axe-core/playwright` with 0 serious/critical WCAG AA violations.
2. Mobile viewport reaches quick-add within 2 taps and completes search -> watch date + rating -> library persistence end to end.
