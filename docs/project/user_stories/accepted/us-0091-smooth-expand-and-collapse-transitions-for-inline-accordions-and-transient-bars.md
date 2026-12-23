---
id: '0091'
title: "Animate both expand and collapse transitions across inline enrichment accordions, BulkWatchActionBar, and RewatchPickBanner"
status: Accepted
created: 2026-12-23
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-91"
governing_prd: "PRD-0011"
scenarios:
  - "MovieCardDetails, CompactWatchRow, and LogWatchModal enrichment sections smoothly expand from 0fr to 1fr and collapse back to 0fr"
  - "Collapsed accordion editors hide inactive controls from keyboard Tab order"
  - "Clearing BulkWatchActionBar selection or dismissing RewatchPickBanner animates exit cleanly instead of hard-cutting"
---

# US-0091 — Animate both expand and collapse transitions across inline enrichment accordions, BulkWatchActionBar, and RewatchPickBanner

## Governing PRD
- [`PRD-0011: Responsive Cinema UI & Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Quinn,
**I want** inline enrichment accordions, `BulkWatchActionBar`, and `RewatchPickBanner` to animate both open and closed cleanly,
**So that** collapsing details or dismissing transient toolbars never snaps abruptly.

## Acceptance Criteria

```gherkin
Scenario: MovieCardDetails, CompactWatchRow, and LogWatchModal enrichment sections smoothly expand from 0fr to 1fr and collapse back to 0fr
  Given an inline enrichment editor on MovieCardDetails, CompactWatchRow, or LogWatchModal
  When the user toggles details open and then closed or cancels
  Then the shared AnimatedAccordion smoothly transitions grid-template-rows from 0fr to 1fr on open and back to 0fr on close

Scenario: Collapsed accordion editors hide inactive controls from keyboard Tab order
  Given an AnimatedAccordion is collapsed
  When a keyboard user tabs through the card or modal
  Then collapsed inputs and buttons inside the accordion are inert and unreachable via Tab

Scenario: Clearing BulkWatchActionBar selection or dismissing RewatchPickBanner animates exit cleanly instead of hard-cutting
  Given BulkWatchActionBar or RewatchPickBanner is visible
  When the user clears the selection or clicks Dismiss
  Then the bar plays a symmetric exit transition before unmounting
```
