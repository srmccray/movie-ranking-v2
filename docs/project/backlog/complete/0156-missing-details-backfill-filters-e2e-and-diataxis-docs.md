---
id: '0156'
title: "Missing-details backfill filters, Playwright E2E WCAG AA suite, and Diataxis documentation refresh"
status: Complete
prs:
  - "#260"
created: 2026-12-27
persona: Robin
target_bc: web
dependencies:
  - TASK-0155
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0006
governing_prds:
  - PRD-0015
governing_stories:
  - US-0156
---

# TASK-0156: Missing-details backfill filters, Playwright E2E WCAG AA suite, and Diataxis documentation refresh

## Summary
Add rapid archive backfill filters and full E2E + docs coverage across Milestones 25–27:

1. **Missing Details Filters (`src/library/queries.py`, `router.py`, `web/src/components/LibraryFilterFlyout.tsx`)**: Filter watches by `missing=format|platform|companions|notes_or_aspects|undated_or_migrated`.
2. **Playwright E2E, WCAG AA Axe & Diataxis Docs (`web/e2e/`, `docs/`)**: Cover half-star logging/bell curve, platforms/aspects, undated toggle, in-drawer edits, export, vocabulary manager, and backfill filters; refresh `docs/` and verify `build-docs`.

## Generative Property Invariants & Mutation Testing Scope
- Playwright E2E + `@axe-core/playwright` + API filter integration tests.

## Definition of Done
1. Backfill filters, Playwright E2E WCAG AA suite, and Diataxis docs build pass cleanly.
