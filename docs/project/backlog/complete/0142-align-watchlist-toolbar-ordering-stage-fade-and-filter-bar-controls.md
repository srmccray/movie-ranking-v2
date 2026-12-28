---
id: '0142'
title: "Align Watchlist toolbar ordering, sort-aware headings, stage fade, and 40px filter bar controls with Movies"
status: Complete
prs: ["#234"]
created: 2026-12-27
persona: Quinn
target_bc: web
dependencies:
  - TASK-0139
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0021
  - ADR-0025
governing_prds:
  - PRD-0013
governing_stories:
  - US-0142
---

# TASK-0142: Align Watchlist toolbar ordering, sort-aware headings, stage fade, and 40px filter bar controls with Movies

## Summary
Bring `WatchlistToolbar`, `WatchlistView`, and `WatchlistFilterBar` into 1:1 visual and structural parity with `Movies` (`LibraryToolbar`, `LibraryView`, `LibraryFilterBar`) while keeping all files `<400` lines:

1. **`web/src/components/WatchlistToolbar.tsx`**:
   - Reorder right-side toolbar controls to `Pick a Watch` -> `.view-mode-toggle` (`Detailed Feed | Compact List | Poster Wall`) -> `Sort by`.
   - Replace non-existent `className="view-mode-group"` with `className="view-mode-toggle"` so buttons get `6px` spacing and `.view-mode-toggle .btn-chip` motion transitions.
   - Update section heading dynamically with `sort` when unfiltered on `Unwatched` (matching `SORT_HEADINGS` in `LibraryToolbar.tsx`).
2. **`web/src/components/WatchlistView.tsx`**:
   - Wrap the active view mode (`feed` / `list` / `wall`) in `<div key={viewMode} className="library-feed-stage">` matching `LibraryView.tsx`.
3. **`web/src/components/WatchlistFilterBar.tsx`**:
   - Upgrade `Unwatched (N)`, `Watched (N)`, `All (N)` status buttons from `.btn-chip` to `40px` `.btn` controls matching `♥ Favorites` and `4+ ★` in `LibraryFilterBar.tsx`.

## Verification Scope
- Vitest tests for toolbar ordering, view-mode spacing/stage fade, sort headings, and `40px` filter bar status buttons; update Playwright selectors in `web/e2e/watchlist.spec.ts` if needed.

## Generative Property Invariants & Mutation Testing Scope
- Pure frontend UI/CSS slice covered by Vitest and Playwright WCAG 2.1 AA (`@axe-core/playwright`); no Python domain modules modified.

## Definition of Done
1. `WatchlistToolbar`, `WatchlistView`, and `WatchlistFilterBar` match `Movies` layout, spacing, headings, and `40px` control heights.
2. Full Python, Web, Infra, and SpecOps preflight passes with all files `<400` lines.
