---
id: '0060'
title: "Experience cohesive 60fps app-wide motion across navigation, flyouts/modals, inline edit accordions, search menus, morphing analytics charts, and tactile micro-interactions"
status: Accepted
created: 2026-12-22
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-60"
governing_prd: "PRD-0011"
scenarios:
  - "Switching top-level pages, library view modes, and segmented controls animates smoothly with sliding indicators and contrast-safe stage reveals"
  - "Flyouts, in-drawer movie push/pop, modals, popovers, inline edit accordions, and search/pill menus animate smoothly without layout jumps"
  - "Toggling Genre Radar Watch Count vs Average Rating and switching Analytics time scopes smoothly morphs SVG polygons, curves, bars, and KPI numerals"
  - "Stars, favorites, buttons, and pills provide crisp tactile feedback while prefers-reduced-motion disables non-essential motion globally"
---

# US-0060 — Experience cohesive 60fps app-wide motion across navigation, flyouts/modals, inline edit accordions, search menus, morphing analytics charts, and tactile micro-interactions

## Governing PRD
- [`PRD-0011: Responsive Cinema UI and Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Quinn,
**I want** fast, purposeful `ease-out` motion (`120ms–260ms`) across page/view switches, flyout/modal/push-pop transitions, inline edit accordions, search dropdowns, SVG chart morphs, and star/favorite/button micro-interactions,
**So that** every state change feels responsive and physically connected while preserving WCAG AA contrast and respecting `prefers-reduced-motion`.

## Acceptance Criteria

```gherkin
Scenario: Switching top-level pages, library view modes, and segmented controls animates smoothly with sliding indicators and contrast-safe stage reveals
  Given a user navigates between Movies, Analytics, and Wrapped or toggles Detailed Feed, Compact List, and Poster Wall
  When the active view or segmented control updates
  Then the active indicator slides smoothly and the incoming stage settles with a fast transform transition while keeping foreground text at opacity 1 for WCAG AA contrast

Scenario: Flyouts, in-drawer movie push/pop, modals, popovers, inline edit accordions, and search/pill menus animate smoothly without layout jumps
  Given a user opens AnalyticsDrilldownDrawer, MovieDetailDrawer, LogWatchModal, LibraryFilterModal, AccountPopover, inline "+ Details" accordions, or MovieAutocomplete/TokenPillInput menus
  When panels open or expand
  Then drawers slide cleanly from the edge, in-drawer movie inspection animates with directional push/pop depth, inline accordions expand via grid-template-rows 0fr->1fr, and autocomplete/pill menus unfurl from top origin

Scenario: Toggling Genre Radar Watch Count vs Average Rating and switching Analytics time scopes smoothly morphs SVG polygons, curves, bars, and KPI numerals
  Given a user views Analytics charts and hero KPIs
  When the user toggles Watch Count vs Average Rating or switches between All-Time, Last 12 Months, and calendar years
  Then GenreRadarChart polygon/point coordinates, Rating Bell Curve paths, bar widths/heights, and KPI tabular numerals interpolate smoothly over ~260ms

Scenario: Stars, favorites, buttons, and pills provide crisp tactile feedback while prefers-reduced-motion disables non-essential motion globally
  Given a user interacts with StarRating, Favorite toggles, buttons, or pills
  When prefers-reduced-motion is enabled
  Then all CSS transitions/animations and JS chart interpolation hooks snap immediately without non-essential motion
```
