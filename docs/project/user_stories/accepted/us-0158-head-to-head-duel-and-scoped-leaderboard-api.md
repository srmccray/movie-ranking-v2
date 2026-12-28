---
id: '0158'
title: "Query optimal head-to-head duel pairs, record outcomes, and view scoped #1..#N leaderboards via API"
status: Accepted
created: 2026-12-27
persona: "Sam"
target_bc: "library"
feature: "FEAT-LIBR-158"
governing_prd: "PRD-0016"
scenarios:
  - "Head-to-head API returns duel pairs, persists outcomes, supports manual reorder, and serves scoped leaderboards"
---

# US-0158 — Query optimal head-to-head duel pairs, record outcomes, and view scoped #1..#N leaderboards via API

## Governing PRD
- [`PRD-0016: Standalone Head-to-Head Movie Ranker and Personal Leaderboard`](../../product/accepted/prd-0016-standalone-head-to-head-movie-ranker.md)

## User Story

**As a** Sam,
**I want** dedicated head-to-head ranking endpoints separate from watch logging,
**So that** I can run duels, skip matchups, manually adjust rank positions, and filter #1..#N leaderboards on demand.

## Acceptance Criteria

```gherkin
Scenario: Head-to-head API returns duel pairs, persists outcomes, supports manual reorder, and serves scoped leaderboards
  Given an authenticated owner with watched movies in the library
  When fetching GET /api/v1/library/rankings/next-duel, posting a duel outcome, reordering a movie, and querying GET /api/v1/library/rankings
  Then the leaderboard returns contiguous 1..N ranks filterable by All-Time, year, or genre_id without modifying watch logs
```
