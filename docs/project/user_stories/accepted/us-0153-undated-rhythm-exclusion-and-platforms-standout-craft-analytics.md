---
id: '0153'
title: "Exclude undated backfills from streaks and cadence while adding Platforms and Standout Craft Analytics"
status: Accepted
created: 2026-12-27
persona: "Sam"
target_bc: "analytics"
feature: "FEAT-ANLY-153"
governing_prd: "PRD-0014"
scenarios:
  - "Undated backfills are included in All-Time stats while excluded from heatmap, streaks, cadence, and calendar-year Wrapped"
  - "Analytics dashboard renders interactive Platforms and Standout Craft cards and drilldowns"
---

# US-0153 — Exclude undated backfills from streaks and cadence while adding Platforms and Standout Craft Analytics

## Governing PRD
- [`PRD-0014: Rich Post-Watch Context, Standout Craft Chips, and Undated Historical Backfill`](../../product/accepted/prd-0014-rich-post-watch-context-and-historical-backfill.md)

## User Story

**As a** Sam,
**I want** undated historical watches excluded from daily streaks, heatmap, weekday/monthly rhythm, and calendar-year Wrapped while adding Platforms and Standout Craft cards to Analytics,
**So that** backfilling old movies keeps my timelines truthful and surfaces which platforms and film crafts drive my highest ratings.

## Acceptance Criteria

```gherkin
Scenario: Undated backfills are included in All-Time stats while excluded from heatmap, streaks, cadence, and calendar-year Wrapped
  Given watches with has_exact_date=false alongside dated watches
  When computing Analytics Dashboard and Wrapped reports
  Then All-Time counts, genres, ratings, platforms, and aspects include undated watches while activity_days, streaks, cadence, and year-scoped Wrapped exclude them

Scenario: Analytics dashboard renders interactive Platforms and Standout Craft cards and drilldowns
  Given watches with watch_platform and standout_aspects
  When viewing Analytics and clicking a platform or aspect bar
  Then the Platforms & Screenings and Standout Craft cards render accurate stats and open matching drilldown flyouts
```
