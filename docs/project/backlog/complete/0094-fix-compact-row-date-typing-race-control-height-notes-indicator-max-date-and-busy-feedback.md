---
id: '0094'
title: "Fix CompactWatchRow date typing race, control height, notes indicator, max-date guard, and busy feedback"
status: Complete
prs:
  - "#144"
created: 2026-12-23
persona: Sam
target_bc: web
dependencies:
  - TASK-0079
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0010
governing_stories:
  - US-0094
---

# TASK-0094: Fix CompactWatchRow date typing race, control height, notes indicator, max-date guard, and busy feedback

## Summary
Eliminate inline-editing races and visual inconsistencies across `CompactWatchRow`, `MovieCard`, `StarRating`, and `BulkWatchActionBar` (`<400` lines/file; `web/package-lock.json` untouched):

1. **Defer Date `PATCH` Until Commit & Enforce `max={today}` (`CompactWatchRow.tsx`, `MovieCard.tsx`)**:
   - Stop firing `PATCH` + `disabled={busy}` on every keystroke while typing a date in `CompactWatchRow`; commit on `onBlur` or `Enter` (or valid non-typing picker change) and enforce `max={todayDateInput()}` on both `CompactWatchRow` and `MovieCard`.
2. **Control Height, Notes Indicator & Busy Feedback (`CompactWatchRow.tsx`, `MovieCardDetails.tsx`, `StarRating.tsx`, `BulkWatchActionBar.tsx`)**:
   - Replace undefined `.btn-icon` on `CompactWatchRow` Favorite with `.btn-chip compact-fmt-btn`, include `tile.notes` and `tile.would_not_rewatch` in `✎ Details` detection + render compact note previews, add `disabled` support to `StarRating`, and show inline `LoadingSpinner` feedback during `CompactWatchRow` and `BulkWatchActionBar` saves.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests and Playwright E2E + `@axe-core/playwright` assertions verify behavioral invariants and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. Manual date typing in `CompactWatchRow` never fires premature `PATCH` requests mid-keystroke, future dates are constrained, notes/One & Done status are surfaced, and in-flight edits disable duplicate star clicks with inline spinner feedback.
2. Vitest, Playwright E2E, and SpecOps invariants pass with `web/package-lock.json` untouched.
