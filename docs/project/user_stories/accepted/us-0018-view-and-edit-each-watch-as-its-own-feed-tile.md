---
id: '0018'
title: "View and edit each watch as its own feed tile"
status: Accepted
created: 2026-12-20
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-18"
governing_prd: "PRD-0002"
scenarios:
  - "Logging a rewatch adds a second tile in the feed without a rewatch button"
  - "Editing stars or watched date inline updates only that watch tile"
  - "Deleting a watch tile removes only that watch event"
---

# US-0018 — View and edit each watch as its own feed tile

## Governing PRD
- [`PRD-0002: Watch Log, Ratings, and Rewatch History`](../../product/accepted/prd-0002-watch-log-and-ratings.md)

## User Story

**As a** Sam,
**I want** every watch and rewatch to appear as its own tile in my recent feed with inline star/date editing and delete,
**So that** I don't need extra rewatch or history modal buttons to see or adjust any viewing.

## Acceptance Criteria

```gherkin
Scenario: Logging a rewatch adds a second tile in the feed without a rewatch button
  Given I have watched a movie once in my feed
  When I search and log that same movie again with a new watch date and rating
  Then the home feed displays two separate tiles for that movie with no Log Rewatch button
```

```gherkin
Scenario: Editing stars or watched date inline updates only that watch tile
  Given two watch tiles exist for the same movie
  When I change the star rating or watched date inline on the newer tile
  Then only that WatchEvent is updated while the earlier tile keeps its original date and rating
```

```gherkin
Scenario: Deleting a watch tile removes only that watch event
  Given two watch tiles exist for the same movie
  When I confirm Delete on one tile
  Then that WatchEvent is removed while the other watch tile remains in my feed
```
