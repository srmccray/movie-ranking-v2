---
id: '0161'
title: "Shorten view-mode chips to Feed/List/Poster/Rank and widen desktop app-shell to 1040px"
status: Complete
created: 2026-12-28
prs:
  - "#271"
persona: Quinn
target_bc: web
dependencies:
  - TASK-0160
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0021
  - ADR-0025
  - ADR-0026
governing_prds:
  - PRD-0011
  - PRD-0013
  - PRD-0016
governing_stories:
  - US-0161
---

# TASK-0161: Shorten view-mode chips to Feed/List/Poster/Rank and widen desktop app-shell to 1040px

## Summary
Prevent desktop toolbar wrapping in `LibraryToolbar` (`Recently Watched`) and keep `Movies` + `Watchlist` consistent (`<400` lines/file):

1. **View-Mode Toggle Copy (`web/src/components/LibraryToolbar.tsx`, `WatchlistToolbar.tsx`)**:
   - Shorten `"Detailed Feed"`, `"Compact List"`, and `"Poster Wall"` to **`"Feed"`**, **`"List"`**, and **`"Poster"`** alongside **`"Rank"`** on `Movies` and across `Watchlist`.
2. **Desktop Shell & Proportional Heatmap (`web/src/styles/app.css`, `analytics.css`, `ActivityHeatmap.tsx`)**:
   - Widen `.app-shell` `max-width` from `960px` to **`1040px`**.
   - Scale `.heatmap-card` cells via CSS custom properties (`13px` / `4px` gap on desktop `>980px`; `11px` / `3px` on `<=980px`) with matching `calc(32px + ... * var(--heatmap-step))` month header positioning in `ActivityHeatmap.tsx`.

## Verification Scope
- Update Vitest (`BulkWatchActions.test.tsx`, `CompactList.test.tsx`, `CinemaUiAndOptimistic.test.tsx`, `WatchlistModesAndDrawer.test.tsx`), Playwright E2E (`app.spec.ts` desktop `1280x800` single-row bounding-box check + `watchlist.spec.ts`), and Diataxis docs (`rank-movies-head-to-head.md`, `curate-watchlist-recommendations.md`, `export-vault-and-curate-archive.md`).

## Generative Property Invariants & Mutation Testing Scope
- Pure frontend UI/CSS slice verified via Vitest and Playwright E2E + `@axe-core/playwright`; zero Python domain modules modified.

## Definition of Done
1. Both `Movies` and `Watchlist` toolbars stay on one horizontal row on desktop (`>=1040px`) with `Feed | List | Poster | Rank` / `Feed | List | Poster`.
2. Full Python, Web, Playwright E2E, Infra, and SpecOps preflight passes with all files `<400` lines.
