---
id: '0034'
title: "Modernize top navigation bar and compact account header"
status: Accepted
created: 2026-12-21
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-34"
governing_prd: "PRD-0011"
scenarios:
  - "Desktop viewport renders a unified single-row top bar with integrated navigation and compact account control"
  - "Mobile viewport hides desktop tab strip in favor of thumb-zone bottom navigation and compact top brand bar"
---

# US-0034 — Modernize top navigation bar and compact account header

## Governing PRD
- [`PRD-0011: Responsive Cinema UI and Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Quinn,
**I want** a unified single-row top navigation bar with a clean brand lockup, integrated section navigation, and compact account control,
**So that** the header looks modern and cinema-focused without stacked boxes, raw email clutter, or wasted vertical space.

## Acceptance Criteria

```gherkin
Scenario: Desktop viewport renders a unified single-row top bar with integrated navigation and compact account control
  Given an authenticated user opens the app on a desktop viewport
  When the unified top header renders
  Then a single compact 56 to 60px top bar displays the brand lockup, segmented navigation for Movies, Analytics, and Wrapped, and a compact account pill without raw email text under the title
```

```gherkin
Scenario: Mobile viewport hides desktop tab strip in favor of thumb-zone bottom navigation and compact top brand bar
  Given an authenticated user opens the app on a 390x844 mobile viewport
  When the page renders
  Then the desktop segmented nav is hidden, the thumb-zone BottomNav stays active, and the top bar remains a single compact row with >=44px touch targets
```
