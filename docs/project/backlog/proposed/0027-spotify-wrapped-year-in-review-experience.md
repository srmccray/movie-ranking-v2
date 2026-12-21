---
id: '0027'
title: "Spotify Wrapped-style year in review experience"
status: Proposed
created: 2026-12-21
persona: Sam
target_bc: analytics
dependencies:
  - TASK-0022
  - TASK-0025
  - TASK-0026
governing_adrs:
  - ADR-0013
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0012
governing_stories:
  - US-0032
---

# TASK-0027: Spotify Wrapped-style year in review experience

## Summary
Implement pure domain Wrapped aggregator (`src/analytics/wrapped.py`) and `GET /api/v1/analytics/wrapped/{year}` (supporting specific years, `all` scope, and available years) computed strictly from cached `movies`, `library_entries`, and `watch_events`, plus a `9:16` Spotify Wrapped–inspired `<YearInReviewView />` story-card deck (segmented progress bar, tap/swipe/arrow-key navigation, hours & streak reel, genre aura & cinephile archetype, top director/cast, era span & superlatives, 5-star poster podium, and local HTML5 `<canvas>` PNG summary card download).

## Mutation & Property Scope
`src/analytics/wrapped.py` with Hypothesis `@given(...)` property tests (conservation of totals, non-negative hours, deterministic archetype selection) and `>=80%` Mutmut kill score, plus Playwright E2E & Axe WCAG checks.

## Definition of Done
1. `GET /api/v1/analytics/wrapped/{year}` returns accurate deterministic aggregates for seeded years and clean empty states.
2. Story-card deck navigates via click/tap and arrow keys while respecting `prefers-reduced-motion`.
3. `"Download Summary Card"` exports a valid PNG image locally via `<canvas>` with zero network calls.
