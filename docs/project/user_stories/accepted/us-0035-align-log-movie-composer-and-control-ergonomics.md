---
id: '0035'
title: "Polish movie logging composer layout, control baseline alignment, and feed action hierarchy"
status: Accepted
created: 2026-12-21
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-35"
governing_prd: "PRD-0011"
scenarios:
  - "Selecting a movie from autocomplete opens a cleanly aligned rating and watch-date composer"
  - "Library filter controls and card actions share consistent heights and restrained destructive styling"
---

# US-0035 — Polish movie logging composer layout, control baseline alignment, and feed action hierarchy

## Governing PRD
- [`PRD-0011: Responsive Cinema UI and Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Quinn,
**I want** uniform control heights, crisp baseline alignment in the movie logging composer and filter bar, and a restrained action hierarchy on feed cards,
**So that** the interface feels cohesive, intentional, and effortless to scan and tap on both desktop and mobile.

## Acceptance Criteria

```gherkin
Scenario: Selecting a movie from autocomplete opens a cleanly aligned rating and watch-date composer
  Given an authenticated user selects a movie from the Log a Movie autocomplete
  When the rating, watch date, "+ Add details", and "Save Watch" controls render
  Then all controls share uniform baseline alignment and 40px control height with zero stray bottom-margin offsets or awkward wide-card dead space
```

```gherkin
Scenario: Library filter controls and card actions share consistent heights and restrained destructive styling
  Given an authenticated user views the watched library feed
  When inspecting the filter bar and watch cards
  Then filter inputs, selects, and chips align cleanly in grouped rows and idle Delete triggers use a quiet muted style until hover or confirmation
```
