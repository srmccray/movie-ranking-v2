---
id: '0100'
title: "Fix ActivityHeatmap scope copy, People drilldown cross-links, tab scroll reset, and watch-feed error recovery"
status: Complete
prs:
  - "#150"
created: 2026-12-23
persona: Sam
target_bc: web
dependencies:
  - TASK-0078
  - TASK-0080
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0003
governing_stories:
  - US-0100
---

# TASK-0100: Fix ActivityHeatmap scope copy, People drilldown cross-links, tab scroll reset, and watch-feed error recovery

## Summary
Fix misleading Analytics scope labels, missing Director/Cast cross-links, preserved scroll across tab switches, and silent watch-feed load failures (`<400` lines/file; `web/package-lock.json` untouched):

1. **Scope-Aware `ActivityHeatmap` Copy & `GenreRadarChart` Polish (`ActivityHeatmap.tsx`, `AnalyticsView.tsx`, `GenreRadarChart.tsx`)**:
   - Pass active `scope` / `selectedYear` to `ActivityHeatmap` so the subtitle reflects `"in 2025"`, `"in the last 12 months"`, or `"all-time"` instead of hardcoded `"in the last year"`.
   - Prevent `GenreRadarChart` left/right label clipping on narrow columns and preserve keyboard focus return when opening genre drilldowns from radar controls.
2. **People Cross-Links & Tab Scroll Reset (`drilldownFilters.ts`, `App.tsx`)**:
   - Support `director` and `cast` in `canDrilldownOpenInMovies` and `applyDrilldownToWatchFilters` (`filters.q = value`), and reset scroll to top when switching top-level tabs (`Movies` / `Analytics` / `Wrapped`) or jumping via `Open in Movies →`.
3. **Watch-Feed Error State & Retry (`useWatchFeed.ts`, `LibraryView.tsx`)**:
   - Catch and expose `feedError` across `loadWatches` and `loadMore` (avoiding unhandled rejections on `void loadWatches(...)`) and render an accessible `.error-banner` with a `Retry` button instead of a false empty-library state.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests and Playwright E2E + `@axe-core/playwright` assertions verify behavioral invariants and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. `ActivityHeatmap` shows accurate scope copy, Director/Cast drilldowns cross-link into Movies, tab switches reset scroll, and watch-feed/load-more errors display a Retry banner.
2. Vitest, Playwright E2E, and SpecOps invariants pass with `web/package-lock.json` untouched.
