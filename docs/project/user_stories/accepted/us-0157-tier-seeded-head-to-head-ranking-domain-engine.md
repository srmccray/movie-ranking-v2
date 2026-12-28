---
id: '0157'
title: "Maintain tier-seeded head-to-head personal movie rank ordering in pure domain logic"
status: Accepted
created: 2026-12-27
persona: "Sam"
target_bc: "library"
feature: "FEAT-LIBR-157"
governing_prd: "PRD-0016"
scenarios:
  - "Binary-insertion duel engine seeds unranked films by star rating and converges rank order deterministically"
---

# US-0157 — Maintain tier-seeded head-to-head personal movie rank ordering in pure domain logic

## Governing PRD
- [`PRD-0016: Standalone Head-to-Head Movie Ranker and Personal Leaderboard`](../../product/accepted/prd-0016-standalone-head-to-head-movie-ranker.md)

## User Story

**As a** Sam,
**I want** a pure tier-seeded binary-insertion head-to-head ranking engine,
**So that** ranking movies with tied star ratings converges quickly without asking redundant comparisons.

## Acceptance Criteria

```gherkin
Scenario: Binary-insertion duel engine seeds unranked films by star rating and converges rank order deterministically
  Given watched movies with 0.5–5.0 star ratings and an existing owner rank sequence
  When selecting the next duel candidate and recording a win or skip outcome
  Then the duel pair targets the binary-search midpoint of the movie's star tier and updates rank positions without gaps or duplicates
```
