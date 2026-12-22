---
id: '0052'
title: "Inspect matching watched films in place via a time-scoped slide-over flyout when clicking genres, directors, cast, release decades, or top tags in Analytics"
status: Accepted
created: 2026-12-21
persona: "Sam"
target_bc: "analytics"
feature: "FEAT-ANAL-52"
governing_prd: "PRD-0003"
scenarios:
  - "Clicking a genre, director, cast member, release decade, or top tag opens a time-scoped film list flyout without leaving Analytics"
  - "Clicking a movie inside the drill-down flyout transitions in-place to MovieDetailDrawer with Back breadcrumb navigation"
---

# US-0052 — Inspect matching watched films in place via a time-scoped slide-over flyout when clicking genres, directors, cast, release decades, or top tags in Analytics

## Governing PRD
- [`PRD-0003: Viewing Analytics`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Sam,
**I want** clicking a Genre (on the spiderweb radar or genre bars), Top Director, Most-Watched Cast member, Release Decade, or Top Tag in Analytics to open a time-scoped slide-over flyout listing the matching films—and clicking any film inside that flyout to view its full details in place with a Back button,
**So that** I can explore what I watched without losing my Analytics scroll position or active time scope.

## Acceptance Criteria

```gherkin
Scenario: Clicking a genre, director, cast member, release decade, or top tag opens a time-scoped film list flyout without leaving Analytics
  Given an authenticated user is viewing Analytics under an active time scope (All-Time, Last 12 Months, or YYYY)
  When the user clicks a Genre (radar axis/vertex or genre bar), Top Director, Most-Watched Cast member, Release Decade, or Top Tag
  Then GET /api/v1/analytics/drilldown returns the matching films scoped to that exact time window and AnalyticsDrilldownDrawer opens in place showing the scope badge, Watches/Unique Films/Avg Rating KPIs, and poster film rows without bouncing tabs to Movies
```

```gherkin
Scenario: Clicking a movie inside the drill-down flyout transitions in-place to MovieDetailDrawer with Back breadcrumb navigation
  Given AnalyticsDrilldownDrawer is open with matching watched films
  When the user clicks a film row
  Then the same slide-over drawer transitions in place to show the rich MovieDetailDrawer content with a Back breadcrumb returning to the drill-down list (zero stacked second overlays)
```
