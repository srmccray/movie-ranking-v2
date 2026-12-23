---
id: '0070'
title: "Open library advanced filters in a full-height right-edge slide-over flyout with a scrollable body and sticky Reset / Show Results footer"
status: Accepted
created: 2026-12-22
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-70"
governing_prd: "PRD-0011"
scenarios:
  - "Library advanced filters render as a full-height right-edge slide-over flyout drawer on desktop and bottom sheet on mobile"
  - "Sticky header and sticky Reset / Show Results footer keep actions reachable without scrolling long tag or companion lists"
  - "Closing or resetting the filter flyout restores keyboard focus cleanly to the Filters trigger button"
---

# US-0070 — Open library advanced filters in a full-height right-edge slide-over flyout with a scrollable body and sticky Reset / Show Results footer

## Governing PRD
- [`PRD-0011: Responsive Cinema UI & Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Sam,
**I want** clicking Filters on the Movies page to open a full-height right-edge slide-over flyout with a fixed header and sticky Reset / Show Results footer framing a scrollable filter body,
**So that** I can browse long genre, format, tag, and companion lists comfortably without scrolling the whole page or hunting for the apply button.

## Acceptance Criteria

```gherkin
Scenario: Library advanced filters render as a full-height right-edge slide-over flyout drawer on desktop and bottom sheet on mobile
  Given a user clicks the Filters button in the Movies library filter bar
  When the advanced filter dialog opens
  Then it renders inside .drawer-backdrop and .drawer-panel (full 100dvh right-edge slide-over on desktop and bottom sheet at <= 640px) with role="dialog", aria-modal="true", and aria-label="Advanced library filters"

Scenario: Sticky header and sticky Reset / Show Results footer keep actions reachable without scrolling long tag or companion lists
  Given the user has many tag and Watched with vocabulary pills inside the filter flyout
  When the user scrolls through the filter sections
  Then the top header ("Filter Watched Library" and Close button) and bottom footer ("Reset" and "Show Results") remain pinned inside the flyout while only the middle filter body scrolls

Scenario: Closing or resetting the filter flyout restores keyboard focus cleanly to the Filters trigger button
  Given the library filter flyout is open
  When the user presses Escape, clicks the backdrop, or clicks Close filters, Reset, or Show Results
  Then the flyout closes and returns keyboard focus to the Filters trigger button
```
