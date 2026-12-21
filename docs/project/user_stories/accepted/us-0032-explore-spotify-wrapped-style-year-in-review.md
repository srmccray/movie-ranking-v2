---
id: '0032'
title: "Explore Spotify Wrapped-style year in review"
status: Accepted
created: 2026-12-21
persona: "Sam"
target_bc: "analytics"
feature: "FEAT-ANAL-32"
governing_prd: "PRD-0012"
scenarios:
  - "Opening Wrapped defaults to the latest active year and steps through adaptive story cards"
  - "Activating Download Summary Card exports a taint-safe local PNG summary card via canvas"
---

# US-0032 — Explore Spotify Wrapped-style year in review

## Governing PRD
- [`PRD-0012: Year in Review (Wrapped)`](../../product/accepted/prd-0012-year-in-review-wrapped.md)

## User Story

**As a** Sam,
**I want** an interactive Spotify Wrapped–style Year in Review deck summarizing my movies, hours, genre aura, top directors/actors, superlatives, and top-rated posters with a reliable downloadable summary card,
**So that** I can celebrate and share my viewing year at a glance even when poster CDNs restrict CORS.

## Acceptance Criteria

```gherkin
Scenario: Opening Wrapped defaults to the latest active year and steps through adaptive story cards
  Given an authenticated user has logged watches across one or more calendar years
  When the user navigates to Wrapped and steps forward using click, tap, or arrow keys
  Then GET /api/v1/analytics/wrapped defaults to the latest year with watches and populates adaptive story cards
  And sparse years with only 1 to 3 watches collapse empty superlative slides cleanly without rendering "N/A" cards
```

```gherkin
Scenario: Activating Download Summary Card exports a taint-safe local PNG summary card via canvas
  Given the user reaches the Wrapped summary card
  When the user clicks "Download Summary Card" even if external poster images reject CORS
  Then a local PNG summary card is generated via HTML5 canvas with stylized typographic poster fallback and zero SecurityError failures
```
