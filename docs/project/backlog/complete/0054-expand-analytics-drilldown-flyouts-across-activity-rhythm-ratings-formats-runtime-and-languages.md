---
id: '0054'
title: "Expand Analytics drill-down flyout to Activity Heatmap days, Rating Bell Curve buckets, 12-Month Pace, Weekday Cadence, Venue Formats, Runtime buckets, and World Cinema languages"
status: Complete
completed: 2026-12-22
prs:
  - "#89"
created: 2026-12-22
persona: Sam
target_bc: analytics
dependencies:
  - TASK-0051
  - TASK-0053
  - TASK-0058
  - TASK-0066
governing_adrs:
  - ADR-0007
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0003
  - PRD-0011
governing_stories:
  - US-0054
---

# TASK-0054: Expand Analytics drill-down flyout to Activity Heatmap days, Rating Bell Curve buckets, 12-Month Pace, Weekday Cadence, Venue Formats, Runtime buckets, and World Cinema languages

## Summary
Extend the unified slide-over flyout (`AnalyticsDrilldownDrawer` + `GET /api/v1/analytics/drilldown`) across all remaining interactive Analytics charts and breakdowns (`<400` lines/file, `0` new npm dependencies):

1. **Pure Domain Matchers (`src/analytics/drilldown.py`, `src/analytics/drilldown_matchers.py`)**:
   - Extend `DrilldownKind` with 7 new dimensions (alongside existing `genre | director | cast | decade | tag` for 12 total dimensions, keeping each module `<220` lines, registered in `check_ddd_purity` and `[tool.mutmut]`):
     - `day` (`YYYY-MM-DD`): exact UTC `watched_date` match (`label` formatted e.g. `"Dec 19, 2026"`).
     - `rating` (`1`..`5`): `s.rating == int(value)` within active time scope (`label`: `"4 ★ Watches"`).
     - `month` (`YYYY-MM`): `f"{s.watched_date.year:04d}-{s.watched_date.month:02d}" == value` within active time scope (`label`: `"Dec 2026"`).
     - `weekday` (`0`..`6`): `s.watched_date.weekday() == int(value)` within active time scope (`label`: `"Mondays"`..`"Sundays"`).
     - `format` (`theater | home | airplane`): `(s.watch_format or "").lower() == value.lower()` within active time scope (`label`: `"Theater Watches"`, `"Home Watches"`, `"Airplane Watches"`).
     - `runtime` (`<90m | 90-119m | 120-149m | 150m+`): reuses `_RUNTIME_BUCKETS` from `analytics.dashboard_sections` (`label`: `"Runtime: 120-149m"`).
     - `language` (ISO code, e.g. `en`, `ko`): `(s.original_language or "").strip().lower() == value.strip().lower()` within active time scope (`label`: `"Language: EN"`).
   - Export updated OpenAPI (`web/openapi.json`, `schema.generated.ts`), update `DrilldownKind` in `web/src/api/client.ts`, document the new `kind` values in `docs/reference/api-endpoints.md`, and support `"Open in Movies →"` inside `AnalyticsDrilldownDrawer` when `kind === "rating"` or `kind === "format"` (via `TASK-0066`) in addition to `genre` and `tag`.

2. **Interactive Frontend Triggers (`ActivityHeatmap.tsx`, `AnalyticsRhythmAndBellCurve.tsx`, `AnalyticsDeepDiveCards.tsx`, `AnalyticsView.tsx`)**:
   - **Activity Heatmap**: Preserve hover/focus tooltip & live footer (`"{count} watches on ..."`), and make populated squares (`day.count > 0`) clickable to open `onDrilldown("day", day.dateStr, e.currentTarget)` (zero-watch squares stay non-clickable `cursor: default`).
   - **Rating Bell Curve & Viewing Rhythm**: Make populated `1★`–`5★` bell-curve columns (`kind: "rating"`), populated `12-Month Viewing Pace` month columns (`kind: "month"`), and populated `Weekday Cadence` bars (`kind: "weekday"`) interactive buttons with clear focus/hover affordances.
   - **Venue Formats, Runtime & World Cinema**: Make populated `Venue Formats` rows (`kind: "format"`, preserving `<WatchFormatIcon />` from `TASK-0058`), populated `Runtime` bucket rows (`kind: "runtime"`), and `World Cinema` language badges (`kind: "language"`) interactive buttons alongside existing `Top Tags` (`kind: "tag"`) pills.

3. **Verification Scope**:
   - Hypothesis `@given` + deterministic property tests (`>=80%` `mutmut` kill score on `drilldown.py` and `drilldown_matchers.py`), FastAPI frontdoor & BDD tests, Vitest specs covering all 7 new flyout triggers + in-drawer `MovieDetailDrawer` push/pop, and Playwright E2E + `@axe-core/playwright` checks.

## Generative Property Invariants & Mutation Testing Scope
- **Domain Invariants (`tests/test_analytics_drilldown_properties.py`)**: All 12 `DrilldownKind` dimensions enforce exact time-scope parity, bounded `[1, 5]` average ratings, and deterministic ordering; `src/analytics/drilldown.py` and `src/analytics/drilldown_matchers.py` maintain `>=80%` `mutmut` kill score.
- **UI & Accessibility**: `ActivityHeatmap` preserves live hover/focus previews while opening the day flyout on click, and all new interactive triggers pass `@axe-core/playwright` in Dark and Light themes.

## Definition of Done
1. Clicking populated Activity Heatmap days, Rating Bell Curve stars, 12-Month Viewing Pace months, Weekday Cadence bars, Venue Formats, Runtime buckets, or World Cinema languages opens the time-scoped slide-over flyout with in-drawer `MovieDetailDrawer` push/pop.
2. All files stay `<400` lines and pass `pytest`, `mutmut` (`>=80%`), Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants cleanly.
