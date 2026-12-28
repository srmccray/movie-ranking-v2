---
id: '0142'
title: "Align Watchlist toolbar ordering, sort-aware headings, stage fade, and 40px filter bar controls with Movies"
status: Accepted
created: 2026-12-27
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-142"
governing_prd: "PRD-0013"
scenarios:
  - "Watchlist toolbar orders Pick a Watch before spaced view-mode chips and updates headings with sort"
  - "Watchlist filter bar renders 40px status controls and animates view-mode stage switches"
---

# US-0142 — Align Watchlist toolbar ordering, sort-aware headings, stage fade, and 40px filter bar controls with Movies

## Governing PRD
- [`PRD-0013: Watchlist and Recommendations`](../../product/accepted/prd-0013-watchlist-and-recommendations.md)

## User Story

**As a** Quinn,
**I want** the Watchlist toolbar, view-mode switcher, stage fade, and filter-bar controls ordered and sized consistently with Movies,
**So that** switching between Movies and Watchlist feels like one cohesive application.

## Acceptance Criteria

```gherkin
Scenario: Watchlist toolbar orders Pick a Watch before spaced view-mode chips and updates headings with sort
  Given the WatchlistView with saved recommendations
  When inspecting WatchlistToolbar and changing Sort by
  Then Pick a Watch appears before the spaced view-mode toggle and Sort by
  And the section heading reflects the active sort when unfiltered

Scenario: Watchlist filter bar renders 40px status controls and animates view-mode stage switches
  Given WatchlistFilterBar and WatchlistView
  When inspecting the filter bar status buttons and toggling between Detailed Feed, Compact List, and Poster Wall
  Then Unwatched, Watched, and All render as full-height controls matching Movies
  And the active view mode renders inside .library-feed-stage
```
