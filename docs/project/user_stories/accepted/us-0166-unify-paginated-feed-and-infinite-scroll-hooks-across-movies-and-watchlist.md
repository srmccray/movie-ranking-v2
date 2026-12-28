---
id: US-0166
title: "Unify paginated feed and infinite-scroll hooks across Movies and Watchlist"
status: Accepted
created: 2026-12-28
persona: Quinn
governing_prd: PRD-0017
feature_id: FEAT-WEB-166
---

# US-0166: Unify paginated feed and infinite-scroll hooks across Movies and Watchlist

**As** Quinn,
**I want** `Movies` and `Watchlist` to share a single battle-tested `usePaginatedFeed` and `useInfiniteScrollSentinel` implementation,
**So that** abort handling, deduplicated `loadMore`, `refreshCurrent` window preservation, and stale-tab reloads behave identically everywhere.

## Acceptance Criteria

```gherkin
Feature: Shared Paginated Feed and Infinite Scroll Hooks

  Scenario: usePaginatedFeed handles race cancellation, loadMore deduplication, and refresh windowing
    Given two overlapping fetch requests are triggered
    When the older request settles after the newer request
    Then the stale response is ignored and only the latest page state is committed
    And loadMore deduplicates overlapping item IDs while refreshCurrent preserves loaded page size
```
