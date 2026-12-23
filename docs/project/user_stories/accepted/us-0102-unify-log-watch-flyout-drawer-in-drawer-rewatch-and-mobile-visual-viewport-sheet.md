---
id: '0102'
title: "Convert LogWatchModal to unified DrawerShell flyout with in-drawer rewatch push and mobile visualViewport sheet"
status: Accepted
created: 2026-12-23
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-102"
governing_prd: "PRD-0011"
scenarios:
  - "Selecting a movie opens LogWatchModal inside the unified right-edge DrawerShell flyout"
  - "Logging a rewatch from MovieDetailDrawer pushes in-place inside the same drawer instead of stacking a second dialog"
  - "Mobile viewports size form drawers to visualViewport with 16px inputs and container-only focus scroll"
---

# US-0102 — Convert LogWatchModal to unified DrawerShell flyout with in-drawer rewatch push and mobile visualViewport sheet

## Governing PRD
- [`PRD-0011: Responsive Cinema UI & Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Quinn,
**I want** `LogWatchModal` to use the unified `<DrawerShell>` flyout, push in-place when logging a rewatch from `MovieDetailDrawer`, and anchor mobile form sheets to `window.visualViewport` with `16px` inputs and container-only scroll math,
**So that** mobile keyboards and Safari auto-zoom never push the composer out of view or stack nested modal backdrops.

## Acceptance Criteria

```gherkin
Scenario: Selecting a movie opens LogWatchModal inside the unified right-edge DrawerShell flyout
  Given the user selects a movie from MovieAutocomplete
  When LogWatchModal opens
  Then it renders via DrawerShell portaled to document.body with .log-watch-header, .log-watch-body, and .log-watch-footer

Scenario: Logging a rewatch from MovieDetailDrawer pushes in-place inside the same drawer instead of stacking a second dialog
  Given MovieDetailDrawer is open for a watched movie
  When the user clicks + Log Rewatch
  Then the same drawer pushes in-place to the rewatch form with a ← Back button and zero nested .drawer-backdrop layers

Scenario: Mobile viewports size form drawers to visualViewport with 16px inputs and container-only focus scroll
  Given a mobile viewport <= 767px with window.visualViewport active
  When a form drawer opens and an enrichment field receives focus
  Then --vv-height and --vv-top track visualViewport, .input uses 16px font size, and .log-watch-body scrolls locally without calling Element.scrollIntoView
```
