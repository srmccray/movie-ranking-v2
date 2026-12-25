---
id: '0129'
title: "Add interactive Analytics Hero KPI flyouts for Watches, Watch Time, and Avg Rating"
status: Complete
prs: ["#197"]
created: 2026-12-24
persona: Sam
target_bc: analytics
dependencies:
  - TASK-0051
  - TASK-0054
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0007
  - ADR-0009
  - ADR-0017
governing_prds:
  - PRD-0003
governing_stories:
  - US-0129
---

# TASK-0129: Add interactive Analytics Hero KPI flyouts for Watches, Watch Time, and Avg Rating

## Summary
Deliver Slice 1 of interactive Hero KPI flyouts across `Watches`, `Watch Time`, and `Avg Rating` (`<400` lines/file; `<300` lines/CSS; lockfiles untouched):

1. **Backend `kind="kpi"` Drilldown (`drilldown_matchers.py`, `drilldown.py`, `drilldown_router.py`)**:
   - Add `DrilldownKind = ... | "kpi"`, `DrilldownKpiStat(label, value)`, `summary_kpis`, `subtitle`, and per-item `detail_meta`:
     - `watches`: `"Watch Log"`, ordered most-recently watched first (`Last watched YYYY-MM-DD`).
     - `watch_time`: `"Watch Time & Runtimes"`, ordered by total minutes spent (`watches × runtime_minutes`) descending.
     - `avg_rating`: `"Rating Leaderboard"`, ordered highest rating first with `Mean`, `Mode`, and `5 ★ Share` summary KPIs.
   - Regenerate `web/openapi.json` and `web/src/api/schema.generated.ts`, and update `docs/reference/api-endpoints.md`.
2. **Frontend `<AnalyticsHeroKpiGrid />` & Drawer Enhancements (`AnalyticsHeroKpiGrid.tsx`, `AnalyticsView.tsx`, `AnalyticsDrilldownDrawer.tsx`, `drilldownFilters.ts`, `App.tsx`, `analytics.css`)**:
   - Extract `<AnalyticsHeroKpiGrid />` and turn `Watches`, `Watch Time`, and `Avg Rating` into interactive `<button>` KPI cards.
   - Render `summary_kpis`, `subtitle`, `detail_meta`, an in-drawer `Highest First` / `Lowest First` toggle for `avg_rating`, and `Open in Movies →` sort cross-links (`recent` / `rating`).

## Generative Property Invariants & Mutation Testing Scope
- **Hypothesis & API/BDD (`test_analytics_drilldown_properties.py`, `test_analytics_drilldown.py`, `test_bdd_analytics.py`)**: Verify ordering invariants for `watches`, `watch_time`, and `avg_rating` across arbitrary scoped samples.
- **Mutmut**: `uv run mutmut run && uv run platform-ci mutation-gate --min-score 80` on `src/analytics/drilldown*.py`.

## Definition of Done
1. `Watches`, `Watch Time`, and `Avg Rating` KPI cards open tailored slide-over flyouts with summary KPIs, sort toggle, and Movies cross-links.
2. OpenAPI schema & TS types match, `mutmut >= 80%`, `build-docs`, Vitest, pytest, and all preflight checks pass.
