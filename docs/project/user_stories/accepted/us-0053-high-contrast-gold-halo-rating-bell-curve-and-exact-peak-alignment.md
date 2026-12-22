---
id: '0053'
title: "Distinguish the Rating Bell Curve overlay with softened translucent bars, a Cinema Gold dual-stroke halo curve, peak vertex dots, and exact bar-top alignment"
status: Accepted
created: 2026-12-22
persona: "Quinn"
target_bc: "web"
feature: "FEAT-ANAL-53"
governing_prd: "PRD-0003"
scenarios:
  - "Rating Bell Curve renders softened translucent bars, a Cinema Gold dual-stroke halo curve, and circular peak vertex dots in Dark and Light themes"
  - "Bell-curve vertices align 1:1 with bar tops, taper smoothly to outer baseline edges (0..500), and never collide with count labels"
---

# US-0053 — Distinguish the Rating Bell Curve overlay with softened translucent bars, a Cinema Gold dual-stroke halo curve, peak vertex dots, and exact bar-top alignment

## Governing PRD
- [`PRD-0003: Viewing Analytics`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Quinn,
**I want** the Rating Bell Curve overlay to use softened translucent glass bars paired with a Cinema Gold (`--star-gold`) dual-stroke knockout halo curve, crisp circular peak vertex dots, smooth outer tails, and exact 1:1 bar-top coordinate alignment,
**So that** the distribution curve reads clearly across every star bucket without blending into purple bar fills, slicing count labels, or leaving mid-bar vertical seams.

## Acceptance Criteria

```gherkin
Scenario: Rating Bell Curve renders softened translucent bars, a Cinema Gold dual-stroke halo curve, and circular peak vertex dots in Dark and Light themes
  Given an authenticated user with rated watches across 1 through 5 stars views the Analytics Bento dashboard
  When the Rating Bell Curve card renders in either Dark or Light theme
  Then each histogram bar uses translucent semantic glass tokens with crisp borders, the SVG overlay renders a surface-colored .bell-curve-halo beneath a --star-gold .bell-curve-line, and every non-zero bucket displays a circular peak vertex dot centered on the bar top
```

```gherkin
Scenario: Bell-curve vertices align 1:1 with bar tops, taper smoothly to outer baseline edges (0..500), and never collide with count labels
  Given an authenticated user views the Rating Bell Curve card with populated star buckets
  When buildBellCurveGeometry computes SVG paths and the DOM lays out the 5 rating columns
  Then count labels sit in dedicated headroom above the fixed 96px bar plot without touching the curve, the curve vertices match each bar top 1:1, and the curve and area fill taper smoothly to x=0 and x=500 with zero mid-bar vertical seams
```
