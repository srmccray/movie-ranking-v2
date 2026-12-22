---
id: '0051'
title: "Add time-scoped Analytics drill-down slide-over flyout for genres, directors, cast, decades, and tags with in-drawer movie push/pop"
status: Complete
prs:
  - "#77"
created: 2026-12-21
persona: Sam
target_bc: analytics
dependencies:
  - TASK-0040
  - TASK-0041
  - TASK-0042
governing_adrs:
  - ADR-0007
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0003
  - PRD-0011
governing_stories:
  - US-0052
---

# TASK-0051: Add time-scoped Analytics drill-down slide-over flyout for genres, directors, cast, decades, and tags with in-drawer movie push/pop

## Summary
Replace the single-poster / tab-bounce Analytics interactions with **Option A: Unified Right Slide-Over Flyout + In-Place Push/Pop Movie Details** (`<400` lines/file, `0` new npm deps):

1. **Pure Domain Drill-Down Filter & Endpoint (`src/analytics/drilldown.py`, `src/analytics/dashboard_router.py`, `web/openapi.json`, `web/src/api/client.ts`)**:
   - Add `GET /api/v1/analytics/drilldown?kind=genre|director|cast|decade|tag&value=<str>&scope=all|rolling_12m|year&year=<YYYY>` reusing `_filter_scope` from `dashboard.py` (`0` live TMDB calls).
   - Return `{ kind, value, label, scope, selected_year, total_watches, unique_movies, average_rating, items: [...] }` with Hypothesis `@given` property tests and `>=80%` `mutmut` kill score on `src/analytics/drilldown.py`, plus client-side caching in `web/src/api/client.ts`.
2. **Interactive Triggers Across All 5 Dimensions (`GenreRadarChart.tsx`, `AnalyticsPeopleCards.tsx`, `AnalyticsDeepDiveCards.tsx`, `AnalyticsView.tsx`, `App.tsx`)**:
   - Make spiderweb radar axis labels/vertices (`watch_count > 0`) AND proportional genre bars open the `genre` flyout in place instead of bouncing to `Movies` (with an optional `"Open in Movies →"` footer link inside the flyout when viewing a genre or tag).
   - Update `Top Directors` (`director`), `Most-Watched Cast` (`cast`), `Release Decades` (`decade`), and `Top Tags` (`tag`) to open the drill-down flyout; keep single-film highlights (`Underrated Gem`, `Hot Take`, `Most-Rewatched Films`) opening `MovieDetailDrawer` directly.
3. **Unified Slide-Over Flyout with Push/Pop Movie Detail (`web/src/components/AnalyticsDrilldownDrawer.tsx`, `MovieDetailDrawer.tsx`)**:
   - Reuse `.drawer-backdrop` / `.drawer-panel` tokens for the right-hand slide-over flyout showing scope badge, summary KPIs, and poster film rows.
   - Clicking any film inside the flyout transitions in place to `MovieDetailDrawer` content with a `"← Back to <Label>"` breadcrumb button (zero stacked overlays), `Escape` handling, and focus restoration.
4. **Tests**:
   - Backend Hypothesis/API drilldown tests (`tests/test_analytics_drilldown.py`), updated `AnalyticsBento.test.tsx`, Playwright E2E, and `@axe-core/playwright` Dark & Light mode checks.

## Generative Property Invariants & Mutation Testing Scope
- **Domain Property Invariants**: `compute_drilldown_report` in pure `src/analytics/drilldown.py` enforces exact time-scope parity with `_filter_scope`, non-negative watch counts, bounded `[1, 5]` average ratings, and deterministic ordering across all 5 `DrilldownKind` values (`tests/test_analytics_drilldown.py`).
- **Mutation Testing**: `src/analytics/drilldown.py` maintains `>=80%` mutant kill score under `mutmut`.
- **INVEST & Modularity**: Separates pure `drilldown.py` (`<220` lines), `drilldown_router.py` (`<130` lines), and `AnalyticsDrilldownDrawer.tsx` (`<230` lines) so every file remains `<400` lines.

## Definition of Done
1. Clicking Genre (spiderweb or bar), Top Director, Most-Watched Cast, Release Decade, or Top Tag opens a time-scoped slide-over flyout listing matching watched films without leaving Analytics, and clicking a film pushes/pops in place with `MovieDetailDrawer`.
2. All files stay `<400` lines and pass `pytest`, `mutmut` (`>=80%`), Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants cleanly.
