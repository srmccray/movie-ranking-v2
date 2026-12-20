---
id: '0015'
title: "Persist rich TMDB movie stats and credits"
status: Accepted
created: 2026-12-20
persona: "Sam"
target_bc: "catalog"
feature: "FEAT-CATA-15"
governing_prd: "PRD-0002"
scenarios:
  - "Logging a watch fetches and stores full TMDB stats and credits"
  - "Partial metadata updates never overwrite existing non-null stats"
---

# US-0015 — Persist rich TMDB movie stats and credits

## Governing PRD
- [`PRD-0002: Watch Log, Ratings, and Rewatch History`](../../product/accepted/prd-0002-watch-log-and-ratings.md)

## User Story

**As a** Sam,
**I want** full TMDB movie statistics, credits, and financials persisted in the database when I log or migrate movies,
**So that** future analytics and movie cards have runtime, director, cast, votes, budget, revenue, and IMDb IDs available locally.

## Acceptance Criteria

```gherkin
Scenario: Logging a watch fetches and stores full TMDB stats and credits
  Given TMDB details and credits are available for a movie
  When I log a watch for that movie
  Then the persisted movie record stores runtime_minutes, genres, vote_average, vote_count, overview, tagline, backdrop_url, imdb_id, budget, revenue, director, and top_cast
```

```gherkin
Scenario: Partial metadata updates never overwrite existing non-null stats
  Given a movie already has non-null runtime_minutes, director, and top_cast stored
  When a partial catalog payload without those fields is merged
  Then the existing non-null metadata values are preserved
```
