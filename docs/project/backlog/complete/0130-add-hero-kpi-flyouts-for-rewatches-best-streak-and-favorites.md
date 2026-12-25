---
id: '0130'
title: "Add interactive Analytics Hero KPI flyouts for Rewatch Rate, Best Streak, and Favorites"
status: Complete
prs: ["#198"]
created: 2026-12-24
persona: Sam
target_bc: analytics
dependencies:
  - TASK-0129
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0007
  - ADR-0009
  - ADR-0017
governing_prds:
  - PRD-0003
governing_stories:
  - US-0130
---

# TASK-0130: Add interactive Analytics Hero KPI flyouts for Rewatch Rate, Best Streak, and Favorites

## Summary
Deliver Slice 2 of interactive Hero KPI flyouts completing all 6 Hero KPI tiles (`<400` lines/file; `<300` lines/CSS; lockfiles untouched):

1. **Backend Streak Window & KPI Targets (`domain.py`, `drilldown_matchers.py`, `drilldown.py`, `drilldown_router.py`)**:
   - Add pure `best_streak_window(dates: set[date]) -> tuple[date, date, int] | None` in `src/analytics/domain.py` (tie-broken to most recent longest consecutive run).
   - Add `secondary_label` and `secondary_items` to `DrilldownReport` / `DrilldownResponseDTO` and support `rewatches`, `streak`, and `favorites` under `kind="kpi"`:
     - `rewatches`: multi-watch films (`watches >= 2`), or `secondary_label="Top Rewatch Candidates"` (`not would_not_rewatch`, favorite/rating ordered) when `0` rewatches exist.
     - `streak`: films watched within `best_streak_window` ordered chronologically (`Day 1..N · YYYY-MM-DD`).
     - `favorites`: `is_favorite` films with scope share summary KPIs.
   - Regenerate `web/openapi.json` and `web/src/api/schema.generated.ts`.
2. **Frontend Interactive Cards & Secondary Candidates (`AnalyticsHeroKpiGrid.tsx`, `AnalyticsDrilldownDrawer.tsx`, `drilldownFilters.ts`)**:
   - Enable interactive `<button>` cards for `Rewatch Rate`, `Best Streak`, and `Favorites`.
   - Render `secondary_label` + `secondary_items` when `items.length === 0`, and enable `Open in Movies →` (`rewatches_only: true`, `favorites_only: true`) when `items.length > 0`.

## Generative Property Invariants & Mutation Testing Scope
- **Hypothesis (`test_analytics_properties.py`, `test_analytics_drilldown_properties.py`)**: `best_streak_window` length equals `longest_streak(dates)` and spans contiguous calendar days; `rewatches`, `streak`, and `favorites` preserve domain invariants.
- **Mutmut**: `uv run mutmut run && uv run platform-ci mutation-gate --min-score 80` on `src/analytics/domain.py` and `src/analytics/drilldown*.py`.

## Definition of Done
1. All 6 Hero KPI tiles open tailored flyouts, `0`-rewatch scopes surface actionable Top Rewatch Candidates, and `Best Streak` pinpoints the exact date window and films.
2. OpenAPI schema & TS types match, `mutmut >= 80%`, `build-docs`, Vitest, pytest, and all preflight checks pass.
