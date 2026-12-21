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
  - "Toggling between Detailed Feed and Compact Poster Wall switches presentation cleanly"
  - "In-place optimistic edits update cards without scroll reset, reload flash, or axe violations"
---

# US-0031 — Experience modern performant web and mobile cinema UI

## Governing PRD
- [`PRD-0011: Responsive Cinema UI and Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Quinn,
**I want** a cohesive OLED dark cinema UI with thumb-zone mobile navigation, Detailed Feed vs. Compact Poster Wall view modes, and in-place optimistic inline updates,
**So that** the app feels fast, modern, and effortless on both desktop browsers and mobile phones.

## Acceptance Criteria

```gherkin
Scenario: Mobile and desktop viewports render tailored cinema layouts with accessible touch targets
  Given an authenticated user opens the app at 390x844 mobile or 1440x900 desktop viewports
  Then mobile renders a bottom navigation bar with at least 44px touch targets and zero horizontal overflow
  And desktop renders a multi-column cinema layout with fixed 2:3 lazy-loaded poster containers
```

```gherkin
Scenario: Toggling between Detailed Feed and Compact Poster Wall switches presentation cleanly
  Given an authenticated user is viewing their watched library
  When the user toggles the view mode between "Detailed Feed" and "Compact Poster Wall"
  Then Compact Poster Wall renders a dense 2:3 poster grid with rating and favorite badge overlays
  And activating any poster in either view opens the movie detail drawer
```

```gherkin
Scenario: In-place optimistic edits update cards without scroll reset, reload flash, or axe violations
  Given the watched feed is displayed across multiple loaded scroll pages
  When the user updates a star rating or favorite heart inline
  Then the tile updates in place optimistically without resetting scroll or flashing a full-grid skeleton
  And @axe-core/playwright reports 0 serious or critical WCAG 2.1 AA violations
```
