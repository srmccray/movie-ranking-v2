---
id: '0138'
title: "Watchlist search, Unwatched/Watched/All status chips, filter flyout, and Pick a Watch banner"
status: Complete
prs:
  - "#225"
created: 2026-12-27
persona: Sam
target_bc: web
dependencies:
  - TASK-0137
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0013
governing_stories:
  - US-0138
---

# TASK-0138: Watchlist search, Unwatched/Watched/All status chips, filter flyout, and Pick a Watch banner

## Summary
Deliver Watchlist search, status filtering, slide-over filter flyout, `"Pick a Watch"` banner, sorting, and infinite scroll (`<400` lines/file; `<300` lines/CSS; lockfiles untouched):

1. **Search, Status Chips & Filter Flyout (`WatchlistFilterBar.tsx`, `WatchlistFilterFlyout.tsx`)**:
   - Debounced search (`q`), inline `Unwatched` (default) | `Watched` | `All` status chips with counts, `Filters · N` trigger, removable active filter pills, and right-edge `DrawerShell` flyout for Status, Genre, `Recommended by` frequency chips, and `Tag` frequency chips.
2. **Toolbar, Pick a Watch & Infinite Scroll (`WatchlistToolbar.tsx`, `WatchlistView.tsx`, `useWatchlistFeed.ts`)**:
   - Filter-aware `Pick a Watch` button & `WatchlistPickBanner` (`Inspect` + `+ Log Watch`), 6 sort modes, and `IntersectionObserver` pagination.

## Generative Property Invariants & Mutation Testing Scope
- Vitest tests verifying default `Unwatched` status, debounced search, flyout filter application/reset, removable pills, `Pick a Watch` banner, and sort/pagination behavior; no backend domain changes.

## Definition of Done
1. Users can search, filter by status/genre/recommender/tag, sort, and pick a random unwatched film.
2. `npm --prefix web run lint`, `typecheck`, `test`, and SpecOps preflight pass.
