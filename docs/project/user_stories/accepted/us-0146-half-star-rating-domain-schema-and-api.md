---
id: '0146'
title: "Support 0.5 to 5.0 half-star ratings across domain, persistence, and library API"
status: Accepted
created: 2026-12-27
persona: "Sam"
target_bc: "library"
feature: "FEAT-LIBR-146"
governing_prd: "PRD-0002"
scenarios:
  - "Valid half-star ratings persist and filter cleanly while non-half steps are rejected"
---

# US-0146 — Support 0.5 to 5.0 half-star ratings across domain, persistence, and library API

## Governing PRD
- [`PRD-0002: Watch Log and Ratings`](../../product/accepted/prd-0002-watch-log-and-ratings.md)

## User Story

**As a** Sam,
**I want** to log, edit, and filter movie watches using 0.5-star increments from 0.5 to 5.0,
**So that** I can distinguish good from great films without losing compatibility with existing integer ratings.

## Acceptance Criteria

```gherkin
Scenario: Valid half-star ratings persist and filter cleanly while non-half steps are rejected
  Given an authenticated owner in the Movie Ranking library API
  When logging a 4.5-star watch, editing a watch to 0.5 stars, and filtering GET /api/v1/library/watches by min_rating=4.5
  Then persisted ratings store 4.5 and 0.5 cleanly without rounding away half-star precision
  And submitting an invalid increment such as 3.3 returns an HTTP 422 validation error
```
