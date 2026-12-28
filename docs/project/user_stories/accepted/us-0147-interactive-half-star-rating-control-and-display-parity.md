---
id: '0147'
title: "Rate and display movies in 0.5-star increments across LogWatchModal, cards, compact rows, and drawer"
status: Accepted
created: 2026-12-27
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-147"
governing_prd: "PRD-0002"
scenarios:
  - "Interactive StarRating supports half-star pointer, touch toggle, and keyboard selection"
  - "Half-star ratings format consistently across Movies, Watchlist, and MovieDetailDrawer"
---

# US-0147 — Rate and display movies in 0.5-star increments across LogWatchModal, cards, compact rows, and drawer

## Governing PRD
- [`PRD-0002: Watch Log and Ratings`](../../product/accepted/prd-0002-watch-log-and-ratings.md)

## User Story

**As a** Quinn,
**I want** the interactive star control to support 0.5-star increments via mouse, touch, and keyboard and display half-star ratings uniformly across views,
**So that** rating a movie 3.5 or 4.5 feels effortless and accessible on desktop and mobile.

## Acceptance Criteria

```gherkin
Scenario: Interactive StarRating supports half-star pointer, touch toggle, and keyboard selection
  Given LogWatchModal or MovieCard with the StarRating control
  When clicking the left half of a star, tapping a full star a second time, or pressing ArrowLeft/ArrowRight
  Then the rating updates in 0.5 increments between 0.5 and 5.0 with accessible ARIA state

Scenario: Half-star ratings format consistently across Movies, Watchlist, and MovieDetailDrawer
  Given watches rated 4.0 and 4.5
  When viewing Detailed Feed, Compact List, Poster Wall, Watchlist, and MovieDetailDrawer
  Then whole stars display as 4 ★ and half-stars display as 4.5 ★
```
