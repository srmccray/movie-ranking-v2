---
id: '0005'
title: "Explore my viewing analytics"
status: Accepted
created: 2026-12-20
persona: "Sam"
target_bc: "analytics"
feature: "FEAT-ANAL-05"
governing_prd: "PRD-0003"
scenarios:
  - "Genre breakdown reflects my library"
  - "Rating distribution reflects my library"
  - "Empty library shows zero states"
---

# US-0005 — Explore my viewing analytics

## Governing PRD
- [`PRD-0003: Viewing Analytics`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Sam,
**I want** to "Explore my viewing analytics",
**So that** the analytics context delivers the PRD outcome through its public frontdoor.

## Acceptance Criteria

```gherkin
Scenario: Genre breakdown reflects my library
  Given a seeded library with known genres and `watched_at` dates
  When I request the genre breakdown and activity timeline
  Then counts per genre, unique films, rewatch totals, and timeline buckets match the seed
```

```gherkin
Scenario: Rating distribution reflects my library
  Given a seeded library with known ratings
  When I request the rating distribution
  Then counts per rating 1-5 match the seed
```

```gherkin
Scenario: Empty library shows zero states
  Given a library with no ratings
  When I request analytics
  Then responses are well-formed with zero values
```
