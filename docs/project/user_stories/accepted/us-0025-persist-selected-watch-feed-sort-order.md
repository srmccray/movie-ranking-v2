---
id: '0025'
title: "Persist selected watch feed sort order"
status: Accepted
created: 2026-12-21
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-25"
governing_prd: "PRD-0002"
scenarios:
  - "Switching library sort order preserves the selected sort without resetting to recent"
  - "Out-of-order feed responses never overwrite the newest selected sort"
---

# US-0025 — Persist selected watch feed sort order

## Governing PRD
- [`PRD-0002: Watch Log, Ratings, and Rewatch History`](../../product/accepted/prd-0002-watch-log-and-ratings.md)

## User Story

**As a** Sam,
**I want** my selected library sort order (`rating`, `title`, `year`, `oldest`, `recent`) to remain active after switching the sort control,
**So that** the watch feed never flashes the new order and snaps back to `recent`.

## Acceptance Criteria

```gherkin
Scenario: Switching library sort order preserves the selected sort without resetting to recent
  Given an authenticated user is viewing the watched movies feed sorted by "recent"
  When the user changes the sort selector to "rating"
  Then GET /api/v1/library/watches is requested with sort=rating
  And the feed displays watches ordered by rating without reverting to "recent"
```

```gherkin
Scenario: Out-of-order feed responses never overwrite the newest selected sort
  Given an earlier sort request is still in flight
  When the user selects a newer sort order and its response resolves first
  Then the stale earlier response is ignored and the newer sorted list remains displayed
```
