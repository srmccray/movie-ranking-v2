---
id: '0004'
title: "Browse and manage my library"
status: Accepted
created: 2026-12-20
persona: "Sam"
target_bc: "library"
feature: "FEAT-LIBR-04"
governing_prd: "PRD-0002"
scenarios:
  - "Library pages deterministically"
  - "Delete a single rating"
---

# US-0004 — Browse and manage my library

## Governing PRD
- [`PRD-0002: Watch Log and Ratings`](../../product/accepted/prd-0002-watch-log-and-ratings.md)

## User Story

**As a** Sam,
**I want** to "Browse and manage my library",
**So that** the library context delivers the PRD outcome through its public frontdoor.

## Acceptance Criteria

```gherkin
Scenario: Library pages deterministically
  Given my library has 25 ratings
  When I request page 1 then page 2 with size 10
  Then pages do not overlap and ordering is stable
```

```gherkin
Scenario: Delete a single rating
  Given a rated movie
  When I delete its rating
  Then it no longer appears in my library
```
