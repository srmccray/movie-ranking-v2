---
id: '0003'
title: "Quick-add a movie I just watched"
status: Accepted
created: 2026-12-20
persona: "Sam"
target_bc: "library"
feature: "FEAT-LIBR-03"
governing_prd: "PRD-0002"
scenarios:
  - "Search finds a movie"
  - "Rating a movie adds it to my library"
  - "Re-rating updates instead of duplicating"
---

# US-0003 — Quick-add a movie I just watched

## Governing PRD
- [`PRD-0002: Watch Log and Ratings`](../../product/accepted/prd-0002-watch-log-and-ratings.md)

## User Story

**As a** Sam,
**I want** to "Quick-add a movie I just watched",
**So that** the library context delivers the PRD outcome through its public frontdoor.

## Acceptance Criteria

```gherkin
Scenario: Search finds a movie
  Given the TMDB adapter is faked with fixtures
  When I search for a title
  Then matching movies with year and poster are returned
```

```gherkin
Scenario: Rating a movie adds it to my library
  Given a movie from search
  When I rate it 4 with today's default watch date (or a chosen `watched_at` date)
  Then it appears in my library with rating 4, watch count 1, and that watch date
```

```gherkin
Scenario: Re-rating updates instead of duplicating
  Given a movie rated 4 in my library
  When I edit its existing watch rating to 2
  Then my library still has one entry and one watch for it with rating 2
```
