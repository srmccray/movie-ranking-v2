---
id: '0012'
title: "Record rewatches and watch dates"
status: Accepted
created: 2026-12-20
persona: "Sam"
target_bc: "library"
feature: "FEAT-LIBR-12"
governing_prd: "PRD-0002"
scenarios:
  - "Log a movie with a specific watch date and 1-5 rating"
  - "Record a rewatch without overwriting earlier watch date or rating"
  - "Edit an existing watch entry to fix a date or rating typo"
---

# US-0012 — Record rewatches and watch dates

## Governing PRD
- [`PRD-0002: Watch Log and Ratings`](../../product/accepted/prd-0002-watch-log-and-ratings.md)

## User Story

**As a** Sam,
**I want** to "Record rewatches and watch dates",
**So that** the library context preserves my full viewing history without overwriting prior watches.

## Acceptance Criteria

```gherkin
Scenario: Log a movie with a specific watch date and 1-5 rating
  Given a movie from TMDB search
  When I log it with `watched_at = 2026-11-15` and rating `5`
  Then my library lists the movie with current rating `5`, watch count `1`, and watch date `2026-11-15`
```

```gherkin
Scenario: Record a rewatch without overwriting earlier watch date or rating
  Given a movie I watched on `2025-01-10` with rating `5`
  When I record a rewatch on `2026-12-19` with rating `4`
  Then my library entry shows current rating `4` and watch count `2`, and its watch history returns both watches (`2026-12-19` rated `4`, `2025-01-10` rated `5`)
```

```gherkin
Scenario: Edit an existing watch entry to fix a date or rating typo
  Given a movie with two watches
  When I update the older watch's date via `PATCH /api/v1/watches/{id}`
  Then only that watch is updated and the total watch count remains `2`
```
