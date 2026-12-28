---
id: '0139'
title: "Watchlist compact quick-edit list, bulk action bar, poster wall, and MovieDetailDrawer provenance"
status: Accepted
created: 2026-12-27
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-139"
governing_prd: "PRD-0013"
scenarios:
  - "Watchlist supports Detailed Feed, Compact Quick-Edit List with bulk actions, and Poster Wall"
  - "MovieDetailDrawer inspects unwatched Watchlist films and shows recommendation provenance"
---

# US-0139 — Watchlist compact quick-edit list, bulk action bar, poster wall, and MovieDetailDrawer provenance

## Governing PRD
- [`PRD-0013: Watchlist and Recommendations`](../../product/accepted/prd-0013-watchlist-and-recommendations.md)

## User Story

**As a** Sam,
**I want** to switch Watchlist between Detailed Feed, Compact Quick-Edit List (with bulk tagging/recommenders/delete), and Poster Wall, and see recommendation provenance inside MovieDetailDrawer,
**So that** Watchlist offers the same rapid curation ergonomics as my watched library.

## Acceptance Criteria

```gherkin
Scenario: Watchlist supports Detailed Feed, Compact Quick-Edit List with bulk actions, and Poster Wall
  Given Watchlist items in the WatchlistView
  When switching between Detailed Feed, Compact List, and Poster Wall and applying bulk actions
  Then PATCH /api/v1/library/watchlist/bulk updates selected items and Poster Wall renders compact poster cards

Scenario: MovieDetailDrawer inspects unwatched Watchlist films and shows recommendation provenance
  Given a movie on the Watchlist (unwatched or watched)
  When opening MovieDetailDrawer for that movie
  Then the drawer renders cached metadata, recommendation provenance, and + Log Watch when unwatched
```
