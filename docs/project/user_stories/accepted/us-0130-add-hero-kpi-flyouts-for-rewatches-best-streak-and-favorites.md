---
id: '0130'
title: "Add interactive Analytics Hero KPI flyouts for Rewatch Rate, Best Streak, and Favorites"
status: Accepted
created: 2026-12-24
persona: "Sam"
target_bc: "analytics"
feature: "FEAT-ANAL-130"
governing_prd: "PRD-0003"
scenarios:
  - "Backend drilldown supports kpi targets rewatches, streak, and favorites including zero-rewatch candidate suggestions"
  - "Clicking Rewatch Rate, Best Streak, or Favorites Hero KPI tiles opens tailored flyouts with actionable candidates and Movies cross-links"
---

# US-0130 — Add interactive Analytics Hero KPI flyouts for Rewatch Rate, Best Streak, and Favorites

## Governing PRD
- [`PRD-0003: Viewing Analytics`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Sam,
**I want** clicking Rewatch Rate, Best Streak, or Favorites to open a tailored flyout showing my rewatched films (or top rewatch candidates when none exist), the exact date range and films of my best streak, and my loved films,
**So that** all six Hero KPI tiles are interactive and answer my viewing questions in one tap.

## Acceptance Criteria

```gherkin
Scenario: Backend drilldown supports kpi targets rewatches, streak, and favorites including zero-rewatch candidate suggestions
  Given an authenticated owner with watches across consecutive days and favorites
  When requesting GET /api/v1/analytics/drilldown with kind=kpi and value=rewatches, streak, or favorites
  Then streak returns the exact best consecutive-day window in chronological order, favorites returns loved films, and rewatches returns multi-watch films or Top Rewatch Candidates when zero rewatches exist

Scenario: Clicking Rewatch Rate, Best Streak, or Favorites Hero KPI tiles opens tailored flyouts with actionable candidates and Movies cross-links
  Given the Analytics dashboard has logged watches
  When the user clicks Rewatch Rate, Best Streak, or Favorites
  Then AnalyticsDrilldownDrawer opens with secondary rewatch candidates when empty and Open in Movies links for rewatches_only and favorites_only
```
