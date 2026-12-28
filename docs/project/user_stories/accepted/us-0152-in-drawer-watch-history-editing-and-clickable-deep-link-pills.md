---
id: '0152'
title: "Edit individual watches in MovieDetailDrawer and deep-link credit and person pills to filtered views"
status: Accepted
created: 2026-12-27
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-152"
governing_prd: "PRD-0014"
scenarios:
  - "Watch history rows inside MovieDetailDrawer edit and delete in place"
  - "Clicking Director, Top Cast, Genre, Tag, Companion, or Recommender pills navigates to filtered Movies or Watchlist"
---

# US-0152 — Edit individual watches in MovieDetailDrawer and deep-link credit and person pills to filtered views

## Governing PRD
- [`PRD-0014: Rich Post-Watch Context, Standout Craft Chips, and Undated Historical Backfill`](../../product/accepted/prd-0014-rich-post-watch-context-and-historical-backfill.md)

## User Story

**As a** Quinn,
**I want** to edit or delete any individual watch row directly inside MovieDetailDrawer and click Director, Cast, Genre, Tag, Companion, or Recommender pills to filter my library or watchlist,
**So that** exploring related films or fixing historical watches takes one tap from the detail drawer.

## Acceptance Criteria

```gherkin
Scenario: Watch history rows inside MovieDetailDrawer edit and delete in place
  Given MovieDetailDrawer open for a movie with watches
  When expanding Edit on a watch row, updating its rating or details, or confirming Delete
  Then the watch mutates via the public library API and refreshes both drawer and feed state

Scenario: Clicking Director, Top Cast, Genre, Tag, Companion, or Recommender pills navigates to filtered Movies or Watchlist
  Given MovieDetailDrawer showing director, cast, genre, tag, companion, and recommender metadata
  When clicking any pill
  Then the drawer closes and navigates to Movies or Watchlist pre-filtered to that value
```
