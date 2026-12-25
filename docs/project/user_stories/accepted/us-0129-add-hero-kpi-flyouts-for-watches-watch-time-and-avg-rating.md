---
id: '0129'
title: "Add interactive Analytics Hero KPI flyouts for Watches, Watch Time, and Avg Rating"
status: Accepted
created: 2026-12-24
persona: "Sam"
target_bc: "analytics"
feature: "FEAT-ANAL-129"
governing_prd: "PRD-0003"
scenarios:
  - "Backend drilldown supports kpi targets watches, watch_time, and avg_rating with tailored ordering and summary KPIs"
  - "Clicking Watches, Watch Time, or Avg Rating Hero KPI tiles opens tailored flyouts with sort toggle and Movies cross-links"
---

# US-0129 — Add interactive Analytics Hero KPI flyouts for Watches, Watch Time, and Avg Rating

## Governing PRD
- [`PRD-0003: Viewing Analytics`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Sam,
**I want** clicking the Watches, Watch Time, or Avg Rating Hero KPI tiles to open a time-scoped slide-over flyout tailored to that metric,
**So that** I can immediately inspect recent watch chronology, runtime investments, or highest/lowest-rated films.

## Acceptance Criteria

```gherkin
Scenario: Backend drilldown supports kpi targets watches, watch_time, and avg_rating with tailored ordering and summary KPIs
  Given an authenticated owner with watched movies across dates and runtimes
  When requesting GET /api/v1/analytics/drilldown with kind=kpi and value=watches, watch_time, or avg_rating
  Then watches orders most-recently watched first, watch_time orders by total minutes spent descending, and avg_rating orders highest-rated first with summary_kpis and detail_meta

Scenario: Clicking Watches, Watch Time, or Avg Rating Hero KPI tiles opens tailored flyouts with sort toggle and Movies cross-links
  Given the Analytics dashboard has at least one watch
  When the user clicks Watches, Watch Time, or Avg Rating
  Then AnalyticsDrilldownDrawer opens with tailored summary KPIs, Avg Rating exposes a Highest/Lowest First toggle, and Open in Movies applies matching sort
```
