---
id: '0079'
title: "Preserve collapsed add-watch details, unify enrichment/delete/pill primitives, and split LibraryView and useWatchFeed"
status: Accepted
created: 2026-12-22
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-79"
governing_prd: "PRD-0010"
scenarios:
  - "Collapsing the details accordion before Save Watch preserves entered notes, tags, companions, favorite, and rewatch state"
  - "MovieCard, MovieCardDetails, CompactWatchRow, and MovieDetailDrawer share enrichment draft builders, delete confirmation, and sorted pills"
  - "LibraryView and useWatchFeed stay focused under 230 lines with accurate headings and clean theme mount reads"
---

# US-0079 — Preserve collapsed add-watch details, unify enrichment/delete/pill primitives, and split LibraryView and useWatchFeed

## Governing PRD
- [`PRD-0010: Low-Friction Watch Enrichment, Tags & Favorites`](../../product/accepted/prd-0010-low-friction-watch-enrichment-tags-and-favorites.md)

## User Story

**As a** Sam,
**I want** collapsed details in `InlineAddMoviePanel` to persist on save, watch cards and compact rows to share enrichment/delete/pill primitives, and `LibraryView` / `useWatchFeed` decomposed cleanly,
**So that** entered details are never silently lost, Detailed Feed and Compact List behave identically, and no file approaches the 400-line ceiling.

## Acceptance Criteria

```gherkin
Scenario: Collapsing the details accordion before Save Watch preserves entered notes, tags, companions, favorite, and rewatch state
  Given a user opens + Add details in LogWatchModal, enters notes, tags, and companions, and clicks Hide details
  When clicking Save Watch
  Then all entered enrichment fields are included in the POST /api/v1/library/watches payload

Scenario: MovieCard, MovieCardDetails, CompactWatchRow, and MovieDetailDrawer share enrichment draft builders, delete confirmation, and sorted pills
  Given watch tiles rendered in Detailed Feed, Compact List, and MovieDetailDrawer
  When editing enrichment, clicking two-step Delete, or viewing tags and companion pills
  Then all views use makeEnrichmentDraft/draftToWatchPayload (sorted alphabetically and synced), ConfirmDeleteControl with try/finally error safety, and WatchPillsRow

Scenario: LibraryView and useWatchFeed stay focused under 230 lines with accurate headings and clean theme mount reads
  Given LibraryView, useWatchFeed, BottomNav, and useTheme
  When inspecting headings, filter bar visibility, and module sizes
  Then LibraryView updates its heading for active sort/filters without coupling showFilterBar to onPickRewatch, pure feed reconciliation lives in watchFeedReconcile.ts, and dead props are removed
```
