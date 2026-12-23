---
id: '0105'
title: "Fade out Account popover and transient bars smoothly using an accelerating exit curve"
status: Accepted
created: 2026-12-23
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-105"
governing_prd: "PRD-0011"
scenarios:
  - "Closing the Account popover fades opacity from 1 to 0 with --ease-in-ui without pausing mid-close"
  - "Playwright expectAccessible waits for closing transitions and finite animations before scanning WCAG contrast"
---

# US-0105 — Fade out Account popover and transient bars smoothly using an accelerating exit curve

## Governing PRD
- [`PRD-0011: Responsive Cinema UI & Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Quinn,
**I want** the Account popover, `RewatchPickBanner`, and `BulkWatchActionBar` to fade `opacity: 1 -> 0` using an accelerating `--ease-in-ui` exit curve,
**So that** in-viewport popovers and banners glide away cleanly without shrinking, pausing, and snapping on unmount.

## Acceptance Criteria

```gherkin
Scenario: Closing the Account popover fades opacity from 1 to 0 with --ease-in-ui without pausing mid-close
  Given the Account popover is open in TopNavBar
  When the user closes it via toggle, Escape, blur, or outside click
  Then .account-popover[data-state="closing"] animates from opacity 1 scale 1 to opacity 0 scale 0.95 using --ease-in-ui

Scenario: Playwright expectAccessible waits for closing transitions and finite animations before scanning WCAG contrast
  Given a Playwright test triggers expectAccessible after UI transitions
  When expectAccessible executes
  Then it waits for zero [data-state="closing"] elements and finite running animations to finish before running AxeBuilder
```
