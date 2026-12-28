---
id: '0140'
title: "Analytics Recommendations & Top Recommenders Bento card, drilldown flyout, and cross-links"
status: Complete
created: 2026-12-27
prs:
  - "#228"
persona: Sam
target_bc: analytics
dependencies:
  - TASK-0136
  - TASK-0138
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0007
  - ADR-0009
  - ADR-0026
governing_prds:
  - PRD-0013
  - PRD-0003
governing_stories:
  - US-0140
---

# TASK-0140: Analytics Recommendations & Top Recommenders Bento card, drilldown flyout, and cross-links

## Summary
Tie Watchlist recommendations into Viewing Analytics with a dedicated Bento card, interactive drilldowns, and Watchlist cross-links (`<400` lines/file; `<300` lines/CSS; lockfiles untouched):

1. **Pure Recommender Analytics & Drilldowns (`src/analytics/dashboard_recommendations.py`, `loader.py`, `dashboard.py`, `drilldown.py`, `drilldown_matchers.py`, `router.py`)**:
   - Compute `RecommendationsAnalytics` (`total_recommended`, `watched_count`, `unwatched_count`, Largest-Remainder 100% `watched_pct` / `unwatched_pct`, and `recommenders` ranked by `total_recommendations`, `watched_count`, `watched_avg_rating`, and top anchor movie).
   - Add `kind="recommender"` and `kind="recommendation"` (`__watched__` / `__unwatched__`) drilldowns returning watched items and secondary *"Still on Your Watchlist"* items.
2. **Bento Card & Watchlist Cross-Links (`AnalyticsRecommendationsCard.tsx`, `AnalyticsView.tsx`, `AnalyticsDrilldownDrawer.tsx`, `drilldownFilters.ts`, `App.tsx`)**:
   - Render `Recommendations & Top Recommenders` in `AnalyticsView`, support inspecting unwatched/watched recommendations, and add `Open in Watchlist →` navigation jumping into filtered `Watchlist`.

## Generative Property Invariants & Mutation Testing Scope
- **Hypothesis (`tests/test_analytics_recommendations_properties.py`)**: Exact 100% Largest-Remainder `watched_pct + unwatched_pct == 100` and recommender ranking/hit-rate invariants.
- **Mutmut**: Add `src/analytics/dashboard_recommendations.py` to `[tool.mutmut] only_mutate` (`>=80%` kill score).

## Definition of Done
1. Hypothesis, Mutmut (`>=80%`), API drilldown, and Vitest tests pass.
2. Full preflight passes with all files `<400` lines.
