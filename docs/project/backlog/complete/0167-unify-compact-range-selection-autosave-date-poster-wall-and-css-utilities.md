---
id: '0167'
title: "Unify compact range selection, auto-save date, poster wall, and CSS layout utilities"
status: Complete
created: 2026-12-28
completed: 2026-12-28
persona: Quinn
target_bc: web
dependencies:
  - TASK-0166
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0026
governing_prds:
  - PRD-0017
governing_stories:
  - US-0167
prs:
  - '#285'
---

# TASK-0167: Unify compact range selection, auto-save date, poster wall, and CSS layout utilities

## Summary
Consolidate duplicated compact-list, poster-wall, and flex-layout code across `Movies` and `Watchlist` (`<400` lines/file):

1. **`web/src/hooks/useRangeSelection.ts` & `useAutoSaveDate.ts`**:
   - Unify Shift-click range selection (`CompactWatchList.tsx`, `CompactWatchlistList.tsx`) and debounced date auto-save (`CompactWatchRow.tsx`, `CompactWatchlistRow.tsx`).
2. **Shared `<PosterWallTile>` & CSS Utilities (`PosterWallGrid.tsx`, `WatchlistPosterWallGrid.tsx`, `app.css`)**:
   - Share poster-wall card rendering and replace repeated static inline layout styles with `.row-between`, `.push-end`, and `.mt-2`.

## Verification Scope
- Existing Vitest compact-list, bulk-actions, and poster-wall tests plus full Playwright E2E + `@axe-core/playwright`.

## Generative Property Invariants & Mutation Testing Scope
- Pure frontend UI/CSS slice; zero Python domain modules modified.

## Definition of Done
1. `useRangeSelection`, `useAutoSaveDate`, and `PosterWallTile` remove duplicated compact/poster logic across Movies and Watchlist.
2. Full preflight and Playwright E2E pass.
