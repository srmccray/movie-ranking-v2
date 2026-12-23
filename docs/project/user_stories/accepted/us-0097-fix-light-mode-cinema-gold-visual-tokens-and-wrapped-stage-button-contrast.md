---
id: '0097'
title: "Separate Light Mode graphical Cinema Gold from dark-amber text gold and scope dark-theme interactive tokens inside Wrapped"
status: Accepted
created: 2026-12-23
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-97"
governing_prd: "PRD-0009"
scenarios:
  - "Light Mode renders vibrant WCAG-compliant amber-gold stars, chart strokes, and active rings while keeping text badges >= 4.5:1 contrast"
  - "Wrapped dark stage scopes button hover, active, surface, and accent tokens so Light Mode hover never renders white text on pale lavender"
  - "Both Dark and Light themes pass @axe-core/playwright WCAG 2.1 AA checks across Movies, Analytics, and Wrapped"
---

# US-0097 — Separate Light Mode graphical Cinema Gold from dark-amber text gold and scope dark-theme interactive tokens inside Wrapped

## Governing PRD
- [`PRD-0009: UX Foundations`](../../product/accepted/prd-0009-ux-foundations.md)

## User Story

**As a** Quinn,
**I want** Light Mode to use vibrant gold for stars and chart strokes while keeping text gold accessible, and Wrapped's dark stage to scope its own dark hover/active tokens,
**So that** Light Mode feels crisp and celebratory without muddy brown stars or washed-out white-on-lavender hover states in Wrapped.

## Acceptance Criteria

```gherkin
Scenario: Light Mode renders vibrant WCAG-compliant amber-gold stars, chart strokes, and active rings while keeping text badges >= 4.5:1 contrast
  Given the app is in Light Mode
  When viewing rating stars, bell-curve strokes, radar points, and rating text pills
  Then graphical gold uses vibrant WCAG 1.4.11 compliant amber-gold while text pills use dark-amber --star-gold-text with >= 4.5:1 contrast

Scenario: Wrapped dark stage scopes button hover, active, surface, and accent tokens so Light Mode hover never renders white text on pale lavender
  Given the app theme is set to Light Mode and the user opens Wrapped
  When hovering or activating buttons and controls inside .wrapped-story-card
  Then dark-stage scoped hover, active, surface, and accent tokens maintain high contrast without inheriting pale Light Mode backgrounds

Scenario: Both Dark and Light themes pass @axe-core/playwright WCAG 2.1 AA checks across Movies, Analytics, and Wrapped
  Given Movies, Analytics, and Wrapped views
  When audited with @axe-core/playwright in both Dark and Light themes
  Then zero serious or critical WCAG 2.1 AA contrast violations are reported
```
