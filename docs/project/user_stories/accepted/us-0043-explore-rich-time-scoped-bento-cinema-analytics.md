---
id: '0043'
title: "Explore time-scoped Bento viewing analytics, cinema deep dives, and dynamic year rollover"
status: Accepted
created: 2026-12-21
persona: "Sam"
target_bc: "analytics"
feature: "FEAT-ANAL-43"
governing_prd: "PRD-0003"
scenarios:
  - "Time-scoped analytics dashboard consolidates M1-M7 metrics and rolls over across future calendar years automatically"
  - "Responsive Bento analytics layout pairs integrated genre radar, vertical rating bell curve, and viewing rhythm"
  - "Deep-dive decades, critic calibration, poster-anchored auteurs, and venue/runtime insights cross-link to MovieDetailDrawer and filtered library"
---

# US-0043 — Explore time-scoped Bento viewing analytics, cinema deep dives, and dynamic year rollover

## Governing PRD
- [`PRD-0003: Viewing Analytics`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Sam,
**I want** a time-scoped Bento analytics dashboard surfacing viewing rhythm, critic calibration, release decades, poster-anchored auteurs/cast, and format/runtime insights with automatic future-year rollover,
**So that** the Analytics page feels rich, scannable, and film-centric—with one-click cross-links to film details and filtered watch history—and never needs manual calendar updates at the turn of 2027 or beyond.

## Acceptance Criteria

```gherkin
Scenario: Time-scoped analytics dashboard consolidates M1-M7 metrics and rolls over across future calendar years automatically
  Given an authenticated user with watch events spanning multiple years including 2027 or later
  When GET /api/v1/analytics/dashboard is requested with scope=all, scope=rolling_12m, or scope=year&year=2027
  Then the response computes M1-M7 aggregates from cached Postgres columns in one query and dynamically derives available_years from the runtime UTC clock and watch history without hardcoded year literals
```

```gherkin
Scenario: Responsive Bento analytics layout pairs integrated genre radar, vertical rating bell curve, and viewing rhythm
  Given an authenticated user opens the Analytics view
  When the Bento dashboard renders
  Then a top time-scope pill bar, 6-tile Hero KPI strip, ActivityHeatmap paired with 12-month pace and Mon-Sun weekday cadence, GenreRadarChart with integrated proportional bars, and a 1-5 star vertical bell curve render cleanly with zero duplicate genre list cards and zero serious or critical Axe violations
```

```gherkin
Scenario: Deep-dive decades, critic calibration, poster-anchored auteurs, and venue/runtime insights cross-link to MovieDetailDrawer and filtered library
  Given the Analytics Bento deep-dive cards are rendered
  When the user clicks a highlighted movie poster (underrated gem, hot take, or top director/cast film) or clicks a genre bar
  Then clicking a film highlight opens MovieDetailDrawer in place and clicking a genre switches to the Movies library pre-filtered to that genre
```
