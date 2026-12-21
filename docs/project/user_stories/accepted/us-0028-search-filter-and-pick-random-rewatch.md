---
id: '0028'
title: "Search, filter and pick a random rewatch"
status: Accepted
created: 2026-12-21
persona: "Sam"
target_bc: "library"
feature: "FEAT-LIBR-28"
governing_prd: "PRD-0002"
scenarios:
  - "Searching and filtering the watched library narrows results by title, director, actor, rating, or genre"
  - "Activating Pick a Rewatch surfaces a random high-rated watched movie"
---

# US-0028 — Search, filter and pick a random rewatch

## Governing PRD
- [`PRD-0002: Watch Log, Ratings, and Rewatch History`](../../product/accepted/prd-0002-watch-log-and-ratings.md)

## User Story

**As a** Sam,
**I want** to search and filter my own watched library and roll a random rewatch recommendation from my 4–5 star films,
**So that** I can quickly find a past watch or decide what to rewatch tonight.

## Acceptance Criteria

```gherkin
Scenario: Searching and filtering the watched library narrows results by title, director, actor, rating, or genre
  Given an authenticated user has logged multiple movies with cached directors, cast, and genres
  When the user enters a search query or selects rating, genre, or rewatches filters
  Then GET /api/v1/library/watches returns only matching watch tiles for that owner
```

```gherkin
Scenario: Activating Pick a Rewatch surfaces a random high-rated watched movie
  Given the user has at least one movie rated 4 or 5 stars
  When the user clicks "Pick a Rewatch"
  Then GET /api/v1/library/rewatch-pick returns a qualifying movie from the owner's library and highlights it
```
