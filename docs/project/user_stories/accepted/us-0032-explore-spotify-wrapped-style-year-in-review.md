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
  - "Opening Wrapped navigates through an interactive Year-in-Review story-card deck"
  - "Activating Download Summary Card exports a local PNG summary card via canvas"
---

# US-0032 — Explore Spotify Wrapped-style year in review

## Governing PRD
- [`PRD-0012: Year in Review (Wrapped)`](../../product/accepted/prd-0012-year-in-review-wrapped.md)

## User Story

**As a** Sam,
**I want** an interactive Spotify Wrapped–style Year in Review deck summarizing my movies, hours, genre aura, top directors/actors, superlatives, and top-rated posters with a downloadable summary card,
**So that** I can celebrate and share my viewing year at a glance.

## Acceptance Criteria

```gherkin
Scenario: Opening Wrapped navigates through an interactive Year-in-Review story-card deck
  Given an authenticated user has logged watches in a target year
  When the user navigates to Wrapped and steps forward using click, tap, or arrow keys
  Then GET /api/v1/analytics/wrapped/{year} populates cards for hours watched, genre aura and archetype, top director and cast, era span and superlatives, and 5-star podium
```

```gherkin
Scenario: Activating Download Summary Card exports a local PNG summary card via canvas
  Given the user reaches the Wrapped summary card
  When the user clicks "Download Summary Card"
  Then a local PNG summary card is generated via HTML5 canvas without external image-rendering calls
```
