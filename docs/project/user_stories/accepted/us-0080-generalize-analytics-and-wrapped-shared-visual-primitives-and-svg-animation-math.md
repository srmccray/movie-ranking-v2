---
id: '0080'
title: "Generalize Analytics and Wrapped shared visual primitives and deduplicate SVG and rAF animation math"
status: Accepted
created: 2026-12-22
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-80"
governing_prd: "PRD-0012"
scenarios:
  - "Analytics cards share AnalyticsBarRow and PosterCalloutButton primitives without dead layout branches"
  - "Bell curve Bezier paths, radar vertex math, TMDB genre options, and rAF number interpolation are single-sourced"
  - "Wrapped chapters and canvas share WrappedMovieSpotlight, podium ordering, count-tier sizing, period labels, and WrappedDeckControls"
---

# US-0080 — Generalize Analytics and Wrapped shared visual primitives and deduplicate SVG and rAF animation math

## Governing PRD
- [`PRD-0012: Year in Review (Wrapped)`](../../product/accepted/prd-0012-year-in-review-wrapped.md)

## User Story

**As a** Quinn,
**I want** Analytics horizontal bar lists and poster callout buttons, SVG chart/rAF math, and Wrapped spotlights/podium/deck controls unified into shared primitives,
**So that** Analytics and Wrapped stay visually consistent and every component stays well below 250 lines.

## Acceptance Criteria

```gherkin
Scenario: Analytics cards share AnalyticsBarRow and PosterCalloutButton primitives without dead layout branches
  Given the 7 bar-meter Analytics sections and 10 clickable poster callout sections
  When rendering AnalyticsView, AnalyticsDeepDiveCards, AnalyticsPeopleCards, and AnalyticsCompanionsAndScale
  Then they compose shared AnalyticsBarRow and PosterCalloutButton primitives with dead section="all" and stacked=false branches removed

Scenario: Bell curve Bezier paths, radar vertex math, TMDB genre options, and rAF number interpolation are single-sourced
  Given AnalyticsRhythmAndBellCurve, GenreRadarChart, genreRadar.ts, LibraryFilterFlyout, and useAnimatedNumbers
  When computing SVG paths, genre labels, or rAF number tweens
  Then each algorithm lives in a single shared helper function

Scenario: Wrapped chapters and canvas share WrappedMovieSpotlight, podium ordering, count-tier sizing, period labels, and WrappedDeckControls
  Given YearInReviewView, WrappedStageVisuals, WrappedExtraChapters, and wrappedCanvas.ts
  When rendering slides or exporting the summary PNG
  Then they reuse WrappedMovieSpotlight, shared podium/period/count-tier helpers, and WrappedDeckControls
```
