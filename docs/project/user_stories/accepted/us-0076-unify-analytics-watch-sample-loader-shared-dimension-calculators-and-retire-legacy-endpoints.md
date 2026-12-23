---
id: '0076'
title: "Unify Analytics watch-sample projection, single SQL loader, shared dimension calculators, and retire legacy endpoints"
status: Accepted
created: 2026-12-22
persona: "Sam"
target_bc: "analytics"
feature: "FEAT-ANAL-76"
governing_prd: "PRD-0003"
scenarios:
  - "Analytics bounded context uses one canonical watch-sample projection and one repository loader"
  - "Dashboard, Wrapped, and Drilldown share unified time-scope, leader, companion, tag, calibration, and dimension calculators"
  - "Legacy /api/v1/analytics stats, activity, genres, and ratings routes are retired cleanly"
---

# US-0076 — Unify Analytics watch-sample projection, single SQL loader, shared dimension calculators, and retire legacy endpoints

## Governing PRD
- [`PRD-0003: Viewing Analytics`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Sam,
**I want** Analytics to use one canonical `AnalyticsWatchSample` and SQL loader, share unified time-scope and dimension calculators across Dashboard, Wrapped, and Drilldown, use declarative Pydantic DTOs, and retire the superseded v1-style stats/activity/genres/ratings routes,
**So that** metrics never drift between views and Analytics modules stay concise and maintainable.

## Acceptance Criteria

```gherkin
Scenario: Analytics bounded context uses one canonical watch-sample projection and one repository loader
  Given the analytics package modules for dashboard, wrapped, and drilldown
  When loading a user's watch history from the database
  Then a single loader produces canonical AnalyticsWatchSample records without triplicated dataclasses or intermediate list copies

Scenario: Dashboard, Wrapped, and Drilldown share unified time-scope, leader, companion, tag, calibration, and dimension calculators
  Given a user's watch samples across multiple years and formats
  When computing dashboard, wrapped (with optional today parameter), and drilldown reports
  Then summary KPIs, people leaders, companion stats, tag frequencies, TMDB calibration deltas, runtime buckets, and decades come from shared pure functions

Scenario: Legacy /api/v1/analytics stats, activity, genres, and ratings routes are retired cleanly
  Given the FastAPI application OpenAPI specification and BDD analytics suite
  When requesting /api/v1/analytics/dashboard, /drilldown, and /wrapped
  Then superseded /stats, /activity, /genres, and /ratings routes are retired and all analytics BDD and refresh-mutex tests pass against active endpoints
```
