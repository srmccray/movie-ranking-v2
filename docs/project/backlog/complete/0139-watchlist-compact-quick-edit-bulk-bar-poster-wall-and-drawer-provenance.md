---
id: '0139'
title: "Watchlist compact quick-edit list, bulk enrichment bar, poster wall, and MovieDetailDrawer provenance"
status: Complete
created: 2026-12-27
prs:
  - "#227"
persona: Sam
target_bc: web
dependencies:
  - TASK-0138
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0007
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0013
governing_stories:
  - US-0139
---

# TASK-0139: Watchlist compact quick-edit list, bulk enrichment bar, poster wall, and MovieDetailDrawer provenance

## Summary
Complete all 3 Watchlist view modes (`Detailed Feed`, `Compact List` with bulk actions, `Poster Wall`) and `MovieDetailDrawer` unwatched inspection + provenance (`<400` lines/file; `<300` lines/CSS; lockfiles untouched):

1. **Transactional Bulk Watchlist Endpoint (`src/library/watchlist_bulk_router.py`, `watchlist_repository.py`)**:
   - `PATCH /api/v1/library/watchlist/bulk` supporting batch `add_recommended_by`, `add_tags`, and `delete` with `404` owner isolation.
2. **Compact List, Bulk Bar & Poster Wall (`CompactWatchlistList.tsx`, `CompactWatchlistRow.tsx`, `BulkWatchlistActionBar.tsx`, `WatchlistPosterWallGrid.tsx`, `WatchlistView.tsx`)**:
   - Rapid inline `recommended_at` / details editing, `+ Log Watch`, shift-click multi-select bulk bar, and Poster Wall badges (`On Watchlist` / `★` if watched).
3. **MovieDetailDrawer Decomposition & Provenance (`MovieDetailDrawer.tsx` + `MovieDetailMeta.tsx`)**:
   - Decompose `MovieDetailDrawer.tsx` (`340L`) so every file stays `<300` lines, support unwatched Watchlist inspection (`+ Log Watch` CTA), and render *"Recommended by 👤 … on YYYY-MM-DD"* provenance alongside Watch History.

## Generative Property Invariants & Mutation Testing Scope
- Backend HTTPX tests for `PATCH /api/v1/library/watchlist/bulk` and Vitest tests for Compact List, Bulk Bar, Poster Wall, and `MovieDetailDrawer` provenance.

## Definition of Done
1. All 3 Watchlist view modes and `MovieDetailDrawer` unwatched/watched provenance work end-to-end.
2. Full Python & Web preflight passes with all files `<400` lines.
