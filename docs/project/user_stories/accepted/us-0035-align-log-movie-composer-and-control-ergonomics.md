---
id: '0035'
title: "Polish movie logging modal, control baseline alignment, and feed action hierarchy"
status: Accepted
created: 2026-12-21
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-35"
governing_prd: "PRD-0011"
scenarios:
  - "Selecting a movie from autocomplete opens a focused Log-Watch modal with uniform 40px baseline-aligned controls"
  - "Watch feed cards maintain restrained muted styling for idle Delete actions"
---

# US-0035 — Polish movie logging modal, control baseline alignment, and feed action hierarchy

## Governing PRD
- [`PRD-0011: Responsive Cinema UI and Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Quinn,
**I want** selecting a movie from the sleek single-line search bar to open a focused `480px` Log-Watch Modal (bottom sheet on mobile) with uniform `40px` baseline-aligned controls, plus restrained feed card Delete styling,
**So that** logging a watch causes zero feed layout shift, eliminates horizontal dead space, and feels crisp on both desktop and mobile.

## Acceptance Criteria

```gherkin
Scenario: Selecting a movie from autocomplete opens a focused Log-Watch modal with uniform 40px baseline-aligned controls
  Given an authenticated user searches in the single-line Log a Movie composer and selects a film
  When the focused Log-Watch Modal (or mobile bottom sheet on <768px) opens
  Then rating, watch date, "+ Add details", and "Save Watch" align cleanly on a uniform 40px control baseline with Escape/backdrop dismissal and zero feed layout shift
```

```gherkin
Scenario: Watch feed cards maintain restrained muted styling for idle Delete actions
  Given an authenticated user views the watched library feed
  When inspecting watch cards at rest
  Then idle Delete buttons use a quiet muted style and escalate to danger styling only on hover or Confirm Delete
```
