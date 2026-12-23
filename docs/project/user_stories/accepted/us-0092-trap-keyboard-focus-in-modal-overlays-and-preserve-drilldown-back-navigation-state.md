---
id: '0092'
title: "Trap Tab focus inside aria-modal dialogs, focus primary controls on LogWatchModal open, and preserve Analytics drilldown scroll and focus on Back/Escape"
status: Accepted
created: 2026-12-23
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-92"
governing_prd: "PRD-0009"
scenarios:
  - "Tab and Shift+Tab cycle strictly within open DrawerShell flyouts and LogWatchModal while Account popover closes when focus leaves"
  - "Opening LogWatchModal places initial keyboard focus on the rating control instead of the Close button"
  - "Pressing Escape or Back from a movie pushed inside AnalyticsDrilldownDrawer returns to the drilldown list with scroll offset and trigger focus intact"
---

# US-0092 — Trap Tab focus inside aria-modal dialogs, focus primary controls on LogWatchModal open, and preserve Analytics drilldown scroll and focus on Back/Escape

## Governing PRD
- [`PRD-0009: UX Foundations`](../../product/accepted/prd-0009-ux-foundations.md)

## User Story

**As a** Quinn,
**I want** modal dialogs to trap `Tab` focus, `LogWatchModal` to focus the primary rating control first, and `AnalyticsDrilldownDrawer` to support `Escape` pop-back with preserved scroll and focus,
**So that** keyboard navigation across overlays is predictable and never leaks behind backdrops.

## Acceptance Criteria

```gherkin
Scenario: Tab and Shift+Tab cycle strictly within open DrawerShell flyouts and LogWatchModal while Account popover closes when focus leaves
  Given a DrawerShell flyout or LogWatchModal is open
  When the user presses Tab on the last focusable element or Shift+Tab on the first
  Then focus wraps strictly inside the dialog container, and tabbing out of the Account popover closes it cleanly

Scenario: Opening LogWatchModal places initial keyboard focus on the rating control instead of the Close button
  Given the user selects a movie from MovieAutocomplete
  When LogWatchModal opens
  Then initial keyboard focus lands on the rating control rather than the Close button

Scenario: Pressing Escape or Back from a movie pushed inside AnalyticsDrilldownDrawer returns to the drilldown list with scroll offset and trigger focus intact
  Given the user scrolls AnalyticsDrilldownDrawer and clicks a movie to push MovieDetailDrawer
  When pressing Escape or clicking Back to the drilldown list
  Then the drilldown list returns without closing the entire drawer, restoring the prior scroll offset and movie trigger focus
```
