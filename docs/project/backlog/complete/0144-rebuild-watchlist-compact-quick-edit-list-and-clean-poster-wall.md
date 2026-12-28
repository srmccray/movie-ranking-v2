---
id: '0144'
title: "Rebuild Watchlist Compact Quick-Edit List and clean Poster Wall to match Movies"
status: Complete
prs: ["#236"]
created: 2026-12-27
persona: Sam
target_bc: web
dependencies:
  - TASK-0142
  - TASK-0143
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0021
  - ADR-0025
governing_prds:
  - PRD-0013
governing_stories:
  - US-0144
---

# TASK-0144: Rebuild Watchlist Compact Quick-Edit List and clean Poster Wall to match Movies

## Summary
Rebuild Watchlist `Compact List` and `Poster Wall` using the exact CSS classes, layout geometry, and micro-interactions of `CompactWatchList` / `CompactWatchRow` and `PosterWallGrid` (`<400` lines/file):

1. **`CompactWatchlistList.tsx` & `CompactWatchlistRow.tsx` (`compact_list.css` 1:1 parity)**:
   - Use `.compact-watch-list`, `.compact-select-header`, `.compact-select-all-label`, `<BulkWatchlistActionBar>`, and individual `<article className="compact-watch-row card">` rows.
   - Left `.compact-row-film`: `.compact-select-checkbox`, `28x42` `.compact-row-poster`, `.compact-row-title-wrap` (title button + muted `year · runtime`), and inline spinner.
   - Right `.compact-row-controls`: typing-safe auto-saving `.compact-date-input` for `recommended_at`, `+ Log Watch` (or `Watched · X ★`), `+ Details` / `✎ Details` / `Close` `<AnimatedAccordion>` with `<WatchlistEnrichmentFields />`, and two-step `<ConfirmDeleteControl confirmGroupClassName="compact-delete-confirm" />`.
   - Bottom `.compact-row-pills`: `<WatchPillsRow>` and `.watch-note-preview`.
2. **`WatchlistPosterWallGrid.tsx` (`cinema.css` 1:1 parity & clean unwatched posters)**:
   - Use `.poster-wall-grid` -> `.poster-wall-card` -> `.poster-wall-media` -> `.poster-wall-title`.
   - Keep **unwatched posters clean** with zero overlaid badge text; render `.poster-wall-badges` (`{current_rating} ★`, `♥`) only when `item.is_watched`.

## Verification Scope
- Update `WatchlistModesAndDrawer.test.tsx` and `web/e2e/watchlist.spec.ts` to verify Compact List inline date/details/delete, bulk enrichment, clean unwatched Poster Wall cards, and WCAG AA compliance.

## Generative Property Invariants & Mutation Testing Scope
- Pure frontend UI/CSS slice covered by Vitest and Playwright WCAG 2.1 AA (`@axe-core/playwright`); no Python domain modules modified.

## Definition of Done
1. `CompactWatchlistList`, `CompactWatchlistRow`, and `WatchlistPosterWallGrid` match `Movies` layout, interactions, and clean unwatched poster presentation.
2. `npm --prefix web run test:e2e` and full preflight pass with all files `<400` lines.
