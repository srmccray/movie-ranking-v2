---
id: '0078'
title: "Unify accessible DrawerShell, dialog focus lifecycle, MovieDetailInspector hook, and vocabulary hook"
status: Accepted
created: 2026-12-22
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-78"
governing_prd: "PRD-0011"
scenarios:
  - "All flyout drawers and LogWatchModal share unified Escape, backdrop click, scroll lock, aria-labelledby, and focus-restoration behavior"
  - "LibraryView, AnalyticsView, and AnalyticsDrilldownDrawer share useMovieDetailInspector and drilldown filter mapping"
  - "LibraryFilterFlyout uses DrawerShell, useLibraryVocabulary, and unified Tag/Companion quick-filter sections"
---

# US-0078 — Unify accessible DrawerShell, dialog focus lifecycle, MovieDetailInspector hook, and vocabulary hook

## Governing PRD
- [`PRD-0011: Responsive Cinema UI & Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Quinn,
**I want** all flyout drawers and `LogWatchModal` to share one accessible `useDialogLifecycle` / `<DrawerShell>` pattern, plus shared `useMovieDetailInspector` and `useLibraryVocabulary` hooks,
**So that** focus entry/return, Escape handling, body scroll lock, and movie inspection work identically everywhere without duplicated boilerplate or raw DOM queries.

## Acceptance Criteria

```gherkin
Scenario: All flyout drawers and LogWatchModal share unified Escape, backdrop click, scroll lock, aria-labelledby, and focus-restoration behavior
  Given the user opens MovieDetailDrawer, AnalyticsDrilldownDrawer, LibraryFilterFlyout, or LogWatchModal
  When pressing Escape, clicking the backdrop, or closing/saving the dialog
  Then body scroll is locked while open, aria-labelledby references the heading ID, and focus restores cleanly via refs without document.querySelector hacks

Scenario: LibraryView, AnalyticsView, and AnalyticsDrilldownDrawer share useMovieDetailInspector and drilldown filter mapping
  Given the user inspects a movie from Movies, Analytics cards, or the Drilldown drawer
  When opening the detail drawer or jumping from a filterable drilldown into Movies
  Then all views use useMovieDetailInspector and applyDrilldownToWatchFilters consistently

Scenario: LibraryFilterFlyout uses DrawerShell, useLibraryVocabulary, and unified Tag/Companion quick-filter sections
  Given the user opens the library Filters flyout
  When viewing Tag and Watched with quick-filter pills
  Then both sections render via one shared VocabularyQuickFilterSection component and useLibraryVocabulary hook
```
