---
id: '0090'
title: "Animate closing transitions symmetrically across flyout drawers, LogWatchModal, and the Account popover"
status: Accepted
created: 2026-12-23
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-90"
governing_prd: "PRD-0011"
scenarios:
  - "Closing MovieDetailDrawer, LibraryFilterFlyout, or AnalyticsDrilldownDrawer slides the panel out and fades the backdrop scrim before unmounting"
  - "Closing or saving LogWatchModal and dismissing the Account popover play smooth exit transitions while retaining content snapshot until unmount"
  - "Exit animations snap immediately to unmount when prefers-reduced-motion is enabled"
---

# US-0090 — Animate closing transitions symmetrically across flyout drawers, LogWatchModal, and the Account popover

## Governing PRD
- [`PRD-0011: Responsive Cinema UI & Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Quinn,
**I want** closing a flyout drawer, `LogWatchModal`, or the Account popover to animate smoothly out instead of vanishing on the first click,
**So that** overlay choreography feels symmetrical and responsive on both open and close.

## Acceptance Criteria

```gherkin
Scenario: Closing MovieDetailDrawer, LibraryFilterFlyout, or AnalyticsDrilldownDrawer slides the panel out and fades the backdrop scrim before unmounting
  Given a flyout drawer is open
  When the user clicks Close, clicks the backdrop, or presses Escape
  Then the panel transitions to data-state="closing", slides back out while the backdrop scrim fades, and unmounts after the exit duration

Scenario: Closing or saving LogWatchModal and dismissing the Account popover play smooth exit transitions while retaining content snapshot until unmount
  Given LogWatchModal or the Account popover is open
  When the user closes, saves, or dismisses the overlay
  Then the overlay retains its rendered snapshot during the closing animation and unmounts cleanly once complete

Scenario: Exit animations snap immediately to unmount when prefers-reduced-motion is enabled
  Given prefers-reduced-motion: reduce is active
  When closing any flyout drawer, modal, or Account popover
  Then the overlay unmounts immediately without waiting for an exit timer
```
