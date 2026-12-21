---
id: '0031'
title: "Experience modern performant web and mobile cinema UI"
status: Accepted
created: 2026-12-21
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-31"
governing_prd: "PRD-0011"
scenarios:
  - "Mobile and desktop viewports render tailored cinema layouts with accessible touch targets"
  - "Optimistic inline edits update cards immediately without reloading flash or axe violations"
---

# US-0031 — Experience modern performant web and mobile cinema UI

## Governing PRD
- [`PRD-0011: Responsive Cinema UI and Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Quinn,
**I want** a cohesive OLED dark cinema UI with thumb-zone mobile navigation, adaptive desktop poster grids, and optimistic inline updates,
**So that** the app feels fast, modern, and effortless on both desktop browsers and mobile phones.

## Acceptance Criteria

```gherkin
Scenario: Mobile and desktop viewports render tailored cinema layouts with accessible touch targets
  Given an authenticated user opens the app at 390x844 mobile or 1440x900 desktop viewports
  Then mobile renders a bottom navigation bar with at least 44px touch targets and zero horizontal overflow
  And desktop renders a multi-column cinema layout with fixed 2:3 lazy-loaded poster containers
```

```gherkin
Scenario: Optimistic inline edits update cards immediately without reloading flash or axe violations
  Given the watched feed is displayed
  When the user updates a star rating or favorite heart inline
  Then the UI updates optimistically without flashing an empty or full-grid skeleton state
  And @axe-core/playwright reports 0 serious or critical WCAG 2.1 AA violations
```
