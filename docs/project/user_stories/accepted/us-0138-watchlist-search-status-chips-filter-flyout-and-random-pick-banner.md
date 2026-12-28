---
id: '0138'
title: "Watchlist search, status chips, filter flyout, and Pick a Watch banner"
status: Accepted
created: 2026-12-27
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-138"
governing_prd: "PRD-0013"
scenarios:
  - "WatchlistFilterBar defaults to Unwatched and supports debounced search, status chips, and filter flyout"
  - "Pick a Watch button selects a random unwatched film matching active filters"
---

# US-0138 — Watchlist search, status chips, filter flyout, and Pick a Watch banner

## Governing PRD
- [`PRD-0013: Watchlist and Recommendations`](../../product/accepted/prd-0013-watchlist-and-recommendations.md)

## User Story

**As a** Sam,
**I want** to search my Watchlist, toggle between `Unwatched`, `Watched`, and `All`, filter by genre, recommender, or tag in a slide-over flyout, and tap `Pick a Watch`,
**So that** I can quickly decide what recommended movie to watch tonight.

## Acceptance Criteria

```gherkin
Scenario: WatchlistFilterBar defaults to Unwatched and supports debounced search, status chips, and filter flyout
  Given an owner on the Watchlist tab
  When searching by title/director/notes, toggling status chips, or applying Genre/Recommended by/Tag in WatchlistFilterFlyout
  Then the feed updates with active removable filter pills and matching Watchlist results

Scenario: Pick a Watch button selects a random unwatched film matching active filters
  Given filtered unwatched Watchlist items
  When the user clicks Pick a Watch
  Then WatchlistPickBanner displays the selected film with Inspect and + Log Watch actions
```
