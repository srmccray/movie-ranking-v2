---
id: '0096'
title: "Synchronize LibraryFilterBar active counts and search debounce with LibraryFilterFlyout Reset and remove redundant format-badge tab stops"
status: Accepted
created: 2026-12-23
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-96"
governing_prd: "PRD-0011"
scenarios:
  - "Filters button count reflects all non-search active filters including 4+ stars and quick chips cannot clobber pending search input"
  - "Clicking Reset inside LibraryFilterFlyout resets draft filter selections predictably without silently dropping unrelated search text"
  - "Non-interactive watch format badges omit redundant tabIndex stops and keep hover tooltips within card and drawer bounds"
---

# US-0096 — Synchronize LibraryFilterBar active counts and search debounce with LibraryFilterFlyout Reset and remove redundant format-badge tab stops

## Governing PRD
- [`PRD-0011: Responsive Cinema UI & Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Sam,
**I want** filter counts, debounced search, and flyout `Reset` to stay in sync and non-interactive format badges to stay out of keyboard Tab order,
**So that** combining search with quick chips never drops filters and keyboard navigation stays streamlined.

## Acceptance Criteria

```gherkin
Scenario: Filters button count reflects all non-search active filters including 4+ stars and quick chips cannot clobber pending search input
  Given the user types in the library search box and toggles Favorites or 4+ stars within 200ms
  When the debounced search fires and Filters badge updates
  Then the latest quick-chip state is preserved and the Filters count accurately reflects active flyout filters

Scenario: Clicking Reset inside LibraryFilterFlyout resets draft filter selections predictably without silently dropping unrelated search text
  Given LibraryFilterFlyout is open with active filters and search text
  When clicking Reset
  Then flyout filters reset cleanly while preserving the user's search query

Scenario: Non-interactive watch format badges omit redundant tabIndex stops and keep hover tooltips within card and drawer bounds
  Given WatchFormatBadge renders on a watch card or MovieDetailDrawer row
  When tabbing through cards or hovering a left-edge format badge
  Then the non-interactive badge is skipped by Tab and its tooltip stays inside container bounds
```
