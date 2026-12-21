---
id: '0022'
title: "Zero-dependency polar SVG genre spiderweb radar chart"
status: Complete
prs:
  - "#32"
created: 2026-12-21
persona: Sam
target_bc: web
dependencies:
  - TASK-0015
governing_adrs:
  - ADR-0017
  - ADR-0022
  - ADR-0026
governing_prds:
  - PRD-0003
governing_stories:
  - US-0027
---

# TASK-0022: Zero-dependency polar SVG genre spiderweb radar chart

## Summary
Implement pure polar geometry helpers (`web/src/utils/genreRadar.ts`) and a zero-dependency `<GenreRadarChart />` SVG component in `web/src/components/AnalyticsView.tsx` inspired by v1's 6-axis `GenreChart.tsx` (auto-padding empty default genres when `<6` genres exist), upgraded with a **Watch Count** vs. **Average Rating (`1–5`)** metric toggle, hover/focus callouts, and an accessible screen-reader summary table.

## Mutation & Property Scope
Vitest unit tests on `web/src/utils/genreRadar.ts` polar polygon math + `<GenreRadarChart />` render tests + Playwright E2E & Axe WCAG 2.1 AA checks.

## Definition of Done
1. `AnalyticsView` renders a 6-axis polar SVG spiderweb radar chart with concentric rings and axis labels.
2. Toggling between **Watch Count** and **Average Rating** rescales the polygon cleanly and updates accessible labels.
3. Zero external charting npm packages are added (`ADR-0026`).
