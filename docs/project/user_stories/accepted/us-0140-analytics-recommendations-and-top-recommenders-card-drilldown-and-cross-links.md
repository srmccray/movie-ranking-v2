---
id: '0140'
title: "Analytics Recommendations & Top Recommenders Bento card, drilldown flyouts, and Watchlist cross-links"
status: Accepted
created: 2026-12-27
persona: "Sam"
target_bc: "analytics"
feature: "FEAT-ANAL-140"
governing_prd: "PRD-0013"
scenarios:
  - "Analytics dashboard computes Recommendations & Top Recommenders with exact 100% Watched vs Unwatched split"
  - "Clicking a recommender or status pill opens AnalyticsDrilldownDrawer with Open in Watchlist cross-link"
---

# US-0140 — Analytics Recommendations & Top Recommenders Bento card, drilldown flyouts, and Watchlist cross-links

## Governing PRD
- [`PRD-0013: Watchlist and Recommendations`](../../product/accepted/prd-0013-watchlist-and-recommendations.md)

## User Story

**As a** Sam,
**I want** a Recommendations & Top Recommenders card in Viewing Analytics showing my watched vs. unwatched split, top recommenders' hit rates and average ratings, and interactive drilldown flyouts that cross-link into Watchlist,
**So that** I can see whose movie recommendations I enjoy most.

## Acceptance Criteria

```gherkin
Scenario: Analytics dashboard computes Recommendations & Top Recommenders with exact 100% Watched vs Unwatched split
  Given an owner with Watchlist recommendations (watched and unwatched)
  When requesting GET /api/v1/analytics/dashboard
  Then the response includes recommendations summary with Largest-Remainder 100% split and top recommenders

Scenario: Clicking a recommender or status pill opens AnalyticsDrilldownDrawer with Open in Watchlist cross-link
  Given the Recommendations & Top Recommenders card in AnalyticsView
  When the user clicks a recommender or status pill and clicks Open in Watchlist
  Then AnalyticsDrilldownDrawer displays matching films and navigates to the Watchlist tab filtered to that recommender or status
```
