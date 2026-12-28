---
id: '0145'
title: "Tighten Watchlist toolbar headings and sort labels to prevent desktop wrapping"
status: Complete
prs: ["#239"]
created: 2026-12-27
persona: Quinn
target_bc: web
dependencies:
  - TASK-0142
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0021
  - ADR-0025
governing_prds:
  - PRD-0013
governing_stories:
  - US-0145
---

# TASK-0145: Tighten Watchlist toolbar headings and sort labels to prevent desktop wrapping

## Summary
Match `WatchlistToolbar` headings and `<select>` option labels to `LibraryToolbar`'s concise 2-word cadence (`11–16` chars) and keep toolbar `.section-title` atomic so `WatchlistToolbar` fits on one horizontal row inside `.app-shell` (`928px` content width) on desktop (`<400` lines/file):

1. **`web/src/components/WatchlistToolbar.tsx`**:
   - Update `STATUS_HEADINGS` to `{ unwatched: "Recently Added", watched: "Watched", all: "All Watchlist" }`.
   - Update `UNWATCHED_SORT_HEADINGS` to `{ recent: "Recently Added", oldest: "Oldest Added", tmdb_rating: "Top TMDB Score", runtime: "Shortest Runtime", title: "Watchlist (A–Z)", year: "By Release Year" }`.
   - Update `hasNonStatusFilters` heading to `"Filtered Watchlist"`.
   - Tighten `<select>` option labels to `"Recently Added"`, `"Oldest Added"`, `"TMDB Score"`, `"Shortest Runtime"`, `"Title (A–Z)"`, and `"Release Year"` so the `<select>` intrinsic width drops by `~60px`.
2. **`web/src/styles/app.css`**:
   - Add `.section-header .section-title { white-space: nowrap; }` so toolbar titles + `(count)` never mid-title wrap on intermediate widths while leaving drawer `.section-title` subheadings free to wrap.

## Verification Scope
- Update Vitest suites (`WatchlistView.test.tsx`, `WatchlistFiltersAndPick.test.tsx`) and Playwright E2E (`web/e2e/watchlist.spec.ts`), including a real Chromium desktop (`1280x800`) bounding-box assertion verifying the heading and `Sort by` select share a single horizontal row.

## Generative Property Invariants & Mutation Testing Scope
- Pure frontend UI/CSS slice verified via Vitest and Playwright E2E + `@axe-core/playwright`; zero Python domain modules modified.

## Definition of Done
1. `WatchlistToolbar` renders on one horizontal row on desktop viewports (`>=960px`) with concise headings and sort labels matching `Movies`.
2. Full Python, Web, Playwright E2E, Infra, and SpecOps preflight passes with all files `<400` lines.
