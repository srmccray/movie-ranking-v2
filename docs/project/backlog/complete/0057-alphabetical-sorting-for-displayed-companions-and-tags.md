---
id: '0057'
title: "Sort displayed tags and Watched with companion pills alphabetically on Detailed Feed cards (and consistently across Compact List & MovieDetailDrawer)"
status: Complete
completed: 2026-12-22
prs:
  - "#86"
created: 2026-12-22
persona: Sam
target_bc: web
dependencies:
  - TASK-0045
  - TASK-0048
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0010
  - PRD-0011
governing_stories:
  - US-0057
---

# TASK-0057: Sort displayed tags and Watched with companion pills alphabetically on Detailed Feed cards (and consistently across Compact List & MovieDetailDrawer)

## Summary
Ensure displayed `tags` and `watched_with` companion pills render in deterministic case-insensitive alphabetical (`A–Z`) order across watch cards and detail views (`<400` lines/file, `0` new npm dependencies):

1. **Shared Non-Mutating Sort Helper (`web/src/components/WatchEnrichmentFields.tsx`)**:
   - Export `sortPillsAlphabetically(values: readonly string[] | undefined): string[]` using `[...(values ?? [])].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }))`.
2. **Consistent Alphabetical Display (`MovieCardDetails.tsx`, `MovieDetailDrawer.tsx`)**:
   - Render `sortPillsAlphabetically(tile.tags)` and `sortPillsAlphabetically(tile.watched_with)` in `MovieCardDetails.tsx` (Detailed Feed) and in `MovieDetailDrawer.tsx` (and reuse in `CompactWatchRow.tsx` from `TASK-0055`), preserving backend insertion-order domain contracts while presenting tidy alphabetical pills both on initial load and immediately after inline edits.
3. **Verification Scope**:
   - Add Vitest unit & component assertions (`WatchEnrichment.test.tsx` / `VocabularyCombobox.test.tsx`) and Playwright E2E checks verifying out-of-order inputs (e.g. `["Zoe", "Alice", "bob"]` and `["thriller", "action", "date-night"]`) render in `A–Z` alphabetical order on Detailed Feed cards.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit specs verifying `sortPillsAlphabetically` non-mutation, case-insensitive ordering, and Detailed Feed card pill DOM order + Playwright E2E check.

## Definition of Done
1. Detailed Feed watch cards and `MovieDetailDrawer` render `tags` and `watched_with` pills sorted alphabetically (`A–Z`, case-insensitive) on initial load and immediately after inline saves.
2. All files stay `<400` lines and pass Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants cleanly.
