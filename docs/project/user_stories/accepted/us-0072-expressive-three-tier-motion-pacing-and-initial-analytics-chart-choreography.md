---
id: '0072'
title: "Experience perceptible 3-tier motion pacing across flyouts, views, and morphing charts with initial-load Analytics chart-draw choreography"
status: Accepted
created: 2026-12-22
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-72"
governing_prd: "PRD-0011"
scenarios:
  - "Three-tier motion pacing delivers full-width flyout slides, calm 320ms view transitions, and 450ms-540ms chart and KPI morphs"
  - "Analytics initial data mount triggers staggered card cascades, radar bloom, bell-curve stroke draw, and bar sweeps"
  - "Expressive motion preserves foreground opacity 1 for WCAG 2.1 AA contrast and snaps immediately under prefers-reduced-motion"
---

# US-0072 — Experience perceptible 3-tier motion pacing across flyouts, views, and morphing charts with initial-load Analytics chart-draw choreography

## Governing PRD
- [`PRD-0011: Responsive Cinema UI & Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Quinn,
**I want** navigation changes, slide-over flyouts, and especially Analytics charts and numbers to animate at a deliberate, perceptible cadence both when the page first loads and when switching time scopes or metrics,
**So that** the interface feels genuinely dynamic and easy to follow rather than snapping instantaneously before the eye can register what changed.

## Acceptance Criteria

```gherkin
Scenario: Three-tier motion pacing delivers full-width flyout slides, calm 320ms view transitions, and 450ms-540ms chart and KPI morphs
  Given a user interacts with navigation tabs, view modes, slide-over flyouts, or Analytics filters
  When transitions execute with prefers-reduced-motion disabled
  Then micro-interactions respond in 150ms, flyout drawers slide full-width (translateX(100%) -> 0 in 340ms on desktop; 28px/280ms push-pop; 260ms inline accordions; 320ms 14px page/view settle), KPI counters interpolate over 450ms, and Genre Radar / Rating Bell Curve / bar fills morph over 540ms

Scenario: Analytics initial data mount triggers staggered card cascades, radar bloom, bell-curve stroke draw, and bar sweeps
  Given a user navigates to Viewing Analytics and dashboard data finishes loading
  When the Analytics Bento stage mounts
  Then Hero KPI and Bento cards cascade with 35ms stagger steps, GenreRadarChart blooms outward from center (580ms), Bell Curve and 12-Month Pace bars rise vertically (560ms) alongside a 680ms SVG stroke-dashoffset curve draw, horizontal bars sweep left-to-right (560ms), and ActivityHeatmap ripples subtly by week column

Scenario: Expressive motion preserves foreground opacity 1 for WCAG 2.1 AA contrast and snaps immediately under prefers-reduced-motion
  Given @axe-core/playwright audits Analytics, Movies, and Flyouts or prefers-reduced-motion: reduce is active
  When UI states transition
  Then foreground text remains at opacity: 1 throughout all animations (0 WCAG 2.1 AA violations) and reduced-motion snaps every animation and rAF counter immediately
```
