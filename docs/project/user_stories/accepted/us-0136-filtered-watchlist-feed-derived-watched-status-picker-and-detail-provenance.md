---
id: '0136'
title: "Filtered watchlist feed, derived watched status, random picker, and detail provenance API"
status: Accepted
created: 2026-12-27
persona: "Sam"
target_bc: "library"
feature: "FEAT-LIBR-136"
governing_prd: "PRD-0013"
scenarios:
  - "Watchlist feed defaults to unwatched items and flips automatically when a watch is logged or deleted"
  - "Random Watchlist picker selects an unwatched film matching active filters"
  - "Movie detail endpoint serves unwatched Watchlist movies and recommendation provenance with zero extra TMDB calls"
---

# US-0136 — Filtered watchlist feed, derived watched status, random picker, and detail provenance API

## Governing PRD
- [`PRD-0013: Watchlist and Recommendations`](../../product/accepted/prd-0013-watchlist-and-recommendations.md)

## User Story

**As a** Sam,
**I want** to filter and sort my Watchlist defaulting to unwatched movies, pick a random matching unwatched film, and inspect full cached TMDB details and recommendation provenance for both unwatched and watched recommendations,
**So that** Watchlist state never drifts from my watch log.

## Acceptance Criteria

```gherkin
Scenario: Watchlist feed defaults to unwatched items and flips automatically when a watch is logged or deleted
  Given an owner with a movie on their Watchlist
  When the owner logs a watch for that movie via POST /api/v1/library/watches
  Then GET /api/v1/library/watchlist excludes it by default and surfaces it under status=watched with its rating
  And deleting that only watch restores it to status=unwatched

Scenario: Random Watchlist picker selects an unwatched film matching active filters
  Given an owner with both watched and unwatched Watchlist movies
  When requesting GET /api/v1/library/watchlist/pick with genre_id, tag, or recommended_by filters
  Then the API returns a matching unwatched Watchlist item or 404 when none qualify

Scenario: Movie detail endpoint serves unwatched Watchlist movies and recommendation provenance with zero extra TMDB calls
  Given an unwatched movie on the owner's Watchlist
  When requesting GET /api/v1/library/movies/{movie_id}
  Then the API returns 200 with cached metadata, watch_count 0, and recommendation provenance without calling TMDB
```
