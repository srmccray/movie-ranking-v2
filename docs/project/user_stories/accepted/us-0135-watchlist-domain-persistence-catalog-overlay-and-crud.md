---
id: '0135'
title: "Watchlist domain persistence, catalog overlay, and CRUD API"
status: Accepted
created: 2026-12-27
persona: "Sam"
target_bc: "library"
feature: "FEAT-LIBR-135"
governing_prd: "PRD-0013"
scenarios:
  - "Adding an unwatched movie to Watchlist persists recommendation metadata and merges duplicate recommenders"
  - "Adding an already-watched movie to Watchlist is rejected with 409 Conflict"
  - "Logging a watch for a Watchlist movie carries Watchlist tags onto the new LibraryEntry"
---

# US-0135 — Watchlist domain persistence, catalog overlay, and CRUD API

## Governing PRD
- [`PRD-0013: Watchlist and Recommendations`](../../product/accepted/prd-0013-watchlist-and-recommendations.md)

## User Story

**As a** Sam,
**I want** to save, edit, merge, and delete movie recommendations in my Watchlist via the API, see `on_watchlist` badges in search results, and carry over Watchlist tags when I log a watch,
**So that** my recommendation queue stays accurate, deduplicated, and connected to my watched library.

## Acceptance Criteria

```gherkin
Scenario: Adding an unwatched movie to Watchlist persists recommendation metadata and merges duplicate recommenders
  Given an authenticated owner and an unwatched TMDB movie
  When the owner posts to POST /api/v1/library/watchlist with recommended_by and tags
  Then the API returns 201 with the persisted Watchlist item and caches rich TMDB metadata
  And posting the same movie again with a second recommender returns 200 and merges both recommenders

Scenario: Adding an already-watched movie to Watchlist is rejected with 409 Conflict
  Given an authenticated owner who has already logged a watch for a movie
  When the owner posts that movie to POST /api/v1/library/watchlist
  Then the API returns 409 Conflict

Scenario: Logging a watch for a Watchlist movie carries Watchlist tags onto the new LibraryEntry
  Given a movie on the owner's Watchlist with tags
  When the owner logs their first watch via POST /api/v1/library/watches
  Then the created LibraryEntry inherits the Watchlist tags merged with any watch tags
```
