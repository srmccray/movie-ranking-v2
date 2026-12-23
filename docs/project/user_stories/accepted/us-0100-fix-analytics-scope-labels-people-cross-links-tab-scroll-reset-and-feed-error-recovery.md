---
id: '0100'
title: "Reflect active time scope in ActivityHeatmap, enable Director and Cast Open in Movies cross-links, reset scroll on tab change, and surface watch-feed load errors"
status: Accepted
created: 2026-12-23
persona: "Sam"
target_bc: "web"
feature: "FEAT-ANAL-100"
governing_prd: "PRD-0003"
scenarios:
  - "ActivityHeatmap subtitle reflects the selected year or rolling window and GenreRadarChart preserves focus return without clipping long axis labels"
  - "Director and Cast drilldown flyouts offer Open in Movies cross-navigation and switching top-level tabs resets scroll position cleanly"
  - "Watch feed and load-more API failures render an accessible error banner with Retry instead of unhandled rejections or false empty states"
---

# US-0100 — Reflect active time scope in ActivityHeatmap, enable Director and Cast Open in Movies cross-links, reset scroll on tab change, and surface watch-feed load errors

## Governing PRD
- [`PRD-0003: Viewing Analytics`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Sam,
**I want** `ActivityHeatmap` to label the selected year accurately, `Director` and `Cast` drilldowns to cross-link into Movies, tab switches to reset scroll position, and watch-feed network errors to show a Retry banner,
**So that** Analytics and Library navigation always show truthful state and recover gracefully from failures.

## Acceptance Criteria

```gherkin
Scenario: ActivityHeatmap subtitle reflects the selected year or rolling window and GenreRadarChart preserves focus return without clipping long axis labels
  Given the user selects a specific calendar year or All-Time in Analytics
  When viewing ActivityHeatmap and GenreRadarChart
  Then ActivityHeatmap displays the active period label instead of a hardcoded rolling-year string and GenreRadarChart avoids clipping axis labels while returning focus on close

Scenario: Director and Cast drilldown flyouts offer Open in Movies cross-navigation and switching top-level tabs resets scroll position cleanly
  Given the user opens a Top Directors or Most-Watched Cast drilldown flyout
  When clicking Open in Movies or switching between Movies, Analytics, and Wrapped tabs
  Then Director and Cast drilldowns pre-filter Movies by query and tab switches scroll cleanly to the top

Scenario: Watch feed and load-more API failures render an accessible error banner with Retry instead of unhandled rejections or false empty states
  Given the watch feed or load-more API request fails
  When LibraryView renders
  Then an accessible error banner with a Retry action is shown instead of an empty-library message or unhandled promise rejection
```
