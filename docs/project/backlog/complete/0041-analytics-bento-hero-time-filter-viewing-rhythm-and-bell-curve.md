---
id: '0041'
title: "Analytics Bento layout, time-scope bar, viewing rhythm, integrated radar & rating bell curve"
status: Complete
prs:
  - "#68"
created: 2026-12-21
persona: Quinn
target_bc: web
dependencies:
  - TASK-0022
  - TASK-0033
  - TASK-0040
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0003
  - PRD-0009
  - PRD-0011
governing_stories:
  - US-0043
---

# TASK-0041: Analytics Bento layout, time-scope bar, viewing rhythm, integrated radar & rating bell curve

## Summary
Upgrade `AnalyticsView.tsx` to consume `api.getAnalyticsDashboard(...)` in a single request and reorganize the page into a responsive Bento dashboard with a dynamic top time-scope pill bar (`All-Time`, `Last 12 Months`, plus dynamic `available_years`), 6-tile Hero KPI strip (`M2`), `ActivityHeatmap` paired with 12-Month Viewing Pace & `Mon–Sun` Day-of-Week Rhythm cards (`M5`), integrated `GenreRadarChart` with proportional genre bars & click-to-filter cross-linking (replacing the redundant bottom `Top Genres` card), and a vertical `1★–5★` bell-curve histogram with mode highlight & Critic Calibration badge.

## Scope & Modularity
- Keep `AnalyticsView.tsx`, `GenreRadarChart.tsx`, new Bento subcomponents, and `web/src/styles/analytics.css` strictly `<400` lines per file with `0` new npm dependencies (`ADR-0026`).
- Clicking a genre bar inside `GenreRadarChart` switches to the `Movies` tab pre-filtered by `genre_id`.

## Mutation & Property Scope
Frontend Vitest specs + Playwright E2E + `@axe-core/playwright` WCAG 2.1 AA contrast & responsive viewport checks.

## Definition of Done
1. `AnalyticsView` loads via `GET /api/v1/analytics/dashboard` and renders dynamic time-scope pills, 6 KPIs, rhythm charts, integrated genre radar + cross-link, and vertical `1★–5★` bell curve without the duplicate `Top Genres` card.
2. Every file remains `<400` lines and passes Vitest, Playwright E2E, and `@axe-core/playwright` with 0 serious or critical violations.
