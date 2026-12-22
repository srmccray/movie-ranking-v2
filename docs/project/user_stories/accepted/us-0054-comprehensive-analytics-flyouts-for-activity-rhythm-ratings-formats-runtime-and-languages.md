---
id: '0054'
title: "Inspect matching watched films via the unified slide-over flyout across Activity Heatmap days, Rating Bell Curve buckets, 12-Month Pace, Weekday Cadence, Venue Formats, Runtime buckets, and World Cinema languages"
status: Accepted
created: 2026-12-22
persona: "Sam"
target_bc: "analytics"
feature: "FEAT-ANAL-54"
governing_prd: "PRD-0003"
scenarios:
  - "Clicking a populated Activity Heatmap day preserves hover date/count preview and opens the day's watched films in the slide-over flyout"
  - "Clicking Rating Bell Curve stars, 12-Month Viewing Pace months, Weekday Cadence bars, Venue Formats, Runtime buckets, or World Cinema languages opens a time-scoped film flyout with in-drawer movie push/pop"
---

# US-0054 — Inspect matching watched films via the unified slide-over flyout across Activity Heatmap days, Rating Bell Curve buckets, 12-Month Pace, Weekday Cadence, Venue Formats, Runtime buckets, and World Cinema languages

## Governing PRD
- [`PRD-0003: Viewing Analytics`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Sam,
**I want** clicking populated Activity Heatmap days, Rating Bell Curve star buckets, 12-Month Viewing Pace months, Weekday Cadence bars, Venue Formats, Runtime buckets, or World Cinema language pills in Analytics to open the same time-scoped slide-over flyout showing the matching films—while preserving hover/focus date-and-count previews on the Activity Heatmap—
**So that** every chart and breakdown in Viewing Analytics is directly explorable without leaving the dashboard.

## Acceptance Criteria

```gherkin
Scenario: Clicking a populated Activity Heatmap day preserves hover date/count preview and opens the day's watched films in the slide-over flyout
  Given an authenticated user is viewing the Analytics Activity Heatmap
  When the user hovers or focuses any day square, and clicks a populated day square
  Then the Activity footer still displays the live "{count} watch(es) on {date}" preview on hover/focus, and clicking a populated square queries GET /api/v1/analytics/drilldown?kind=day&value=YYYY-MM-DD and opens AnalyticsDrilldownDrawer listing the films watched on that date
```

```gherkin
Scenario: Clicking Rating Bell Curve stars, 12-Month Viewing Pace months, Weekday Cadence bars, Venue Formats, Runtime buckets, or World Cinema languages opens a time-scoped film flyout with in-drawer movie push/pop
  Given an authenticated user is viewing Analytics under an active time scope (All-Time, Last 12 Months, or YYYY)
  When the user clicks a populated Rating Bell Curve star column, 12-Month Viewing Pace month, Weekday Cadence bar, Venue Format row, Runtime bucket row, or World Cinema language badge
  Then GET /api/v1/analytics/drilldown?kind=...&value=...&scope=... returns the matching films for that dimension and active scope, AnalyticsDrilldownDrawer opens in place with summary KPIs and film rows, and clicking any film transitions in place to MovieDetailDrawer with Back navigation
```
