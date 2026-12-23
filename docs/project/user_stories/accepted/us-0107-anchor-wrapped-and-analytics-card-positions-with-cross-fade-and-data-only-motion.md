---
id: '0107'
title: "Anchor Wrapped and Analytics card positions with clean opacity fades and data-only motion"
status: Accepted
created: 2026-12-23
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WRAP-107"
governing_prd: "PRD-0012"
scenarios:
  - "Wrapped slides, posters, and Analytics cards render at 0px vertical scoot offset with clean opacity fades"
  - "Data-driven visuals keep intentional bloom, fan, sweep, and pedestal growth choreography"
---

# US-0107 — Anchor Wrapped and Analytics card positions with clean opacity fades and data-only motion

## Governing PRD
- [`PRD-0012: Year in Review (Wrapped)`](../../product/accepted/prd-0012-year-in-review-wrapped.md)

## User Story

**As a** Quinn,
**I want** Wrapped slides, posters, and Analytics cards to render in their exact final coordinates with `opacity` cross-fades instead of delayed downward `translateY` scooting,
**So that** chapters and bento cards never appear frozen below their slot and scoot upward into place.

## Acceptance Criteria

```gherkin
Scenario: Wrapped slides, posters, and Analytics cards render at 0px vertical scoot offset with clean opacity fades
  Given a user navigates across Wrapped slides or opens Analytics
  When view-stage, wrapped-kinetic-enter, wrapped-stagger-rise, mr-card-cascade, and mr-kpi-glide animate
  Then they animate opacity 0 to 1 with zero translateY or translateX displacement

Scenario: Data-driven visuals keep intentional bloom, fan, sweep, and pedestal growth choreography
  Given a Wrapped slide renders triptychs, genre aura, era/format sweeps, or podium columns
  When the slide animates in
  Then triptych fan-out, SVG bloom/sweep, and podium baseline scaleY growth remain intact
```
