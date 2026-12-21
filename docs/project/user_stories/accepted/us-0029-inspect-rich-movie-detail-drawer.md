---
id: '0029'
title: "Inspect rich movie detail drawer"
status: Accepted
created: 2026-12-21
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-29"
governing_prd: "PRD-0002"
scenarios:
  - "Selecting a watch card opens an accessible detail drawer with rich TMDB metadata served strictly from Postgres"
  - "Rewatching a cached movie and re-opening its detail drawer avoid redundant TMDB and API calls"
  - "Pressing Escape closes the detail drawer and restores focus to the triggering element"
---

# US-0029 — Inspect rich movie detail drawer

## Governing PRD
- [`PRD-0002: Watch Log, Ratings, and Rewatch History`](../../product/accepted/prd-0002-watch-log-and-ratings.md)

## User Story

**As a** Quinn,
**I want** clicking or tapping a movie poster or title to open an accessible detail drawer showing cached backdrop, tagline, synopsis, director, top cast, runtime, financials, IMDb link, and chronological watch history served strictly from our database without extra TMDB fetches,
**So that** all rich TMDB and personal viewing context is fast, cost-free, and immediately explorable without cluttering the feed.

## Acceptance Criteria

```gherkin
Scenario: Selecting a watch card opens an accessible detail drawer with rich TMDB metadata served strictly from Postgres
  Given an authenticated user is viewing their watched feed
  When the user activates a movie poster or title
  Then GET /api/v1/library/movies/{movie_id} populates a role="dialog" drawer from cached Postgres metadata with zero outbound TMDB calls
  And the drawer displays backdrop, tagline, overview, director, top cast, runtime, budget/revenue, IMDb link, and all watches for that movie
```

```gherkin
Scenario: Rewatching a cached movie and re-opening its detail drawer avoid redundant TMDB and API calls
  Given a movie already exists in Postgres with rich metadata populated
  When the user logs a rewatch via POST /api/v1/library/watches or re-opens the same movie detail drawer in the same session
  Then POST /api/v1/library/watches reuses the cached MovieModel row without calling TMDB
  And the web client serves the memoized movie detail response until a watch for that movie is mutated
```

```gherkin
Scenario: Pressing Escape closes the detail drawer and restores focus to the triggering element
  Given the movie detail drawer is open
  When the user presses the Escape key or clicks the close button
  Then the drawer closes and keyboard focus returns to the triggering card control
```
