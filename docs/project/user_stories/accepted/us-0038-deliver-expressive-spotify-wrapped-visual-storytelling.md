---
id: '0038'
title: "Explore and deliver expressive Spotify Wrapped-inspired visual storytelling and layout"
status: Accepted
created: 2026-12-21
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-38"
governing_prd: "PRD-0012"
scenarios:
  - "Design research spike evaluates visual directions and presents concrete Wrapped layout options before implementation"
  - "Wrapped slides render distinct per-slide visual identity, expressive data graphics, and matching share card aesthetics"
---

# US-0038 — Explore and deliver expressive Spotify Wrapped-inspired visual storytelling and layout

## Governing PRD
- [`PRD-0012: Year in Review (Wrapped)`](../../product/accepted/prd-0012-year-in-review-wrapped.md)

## User Story

**As a** Quinn,
**I want** to first research and compare concrete visual directions for Year in Review (Wrapped) and then elevate the story deck from flat list rows into vibrant, kinetic, Spotify Wrapped–caliber storytelling,
**So that** the rich Wrapped data feels genuinely celebratory, dynamic, and visually distinct per slide while preserving accessibility and performance.

## Acceptance Criteria

```gherkin
Scenario: Design research spike evaluates visual directions and presents concrete Wrapped layout options before implementation
  Given the existing Wrapped backend payload and story deck UI
  When the visual design research spike is completed
  Then three concrete zero-dependency visual directions covering per-slide color/mesh palettes, kinetic typography, tap-zone 9:16 stage navigation, embedded SVG Genre Aura/poster collages, and share-card styling are documented for review prior to UI implementation
```

```gherkin
Scenario: Wrapped slides render distinct per-slide visual identity, expressive data graphics, and matching share card aesthetics
  Given the Neon Cinema Aura + Blurred TMDB Poster Color-Wash Hybrid direction has been selected and implemented across YearInReviewView, WrappedSlideCard, and WrappedStageVisuals
  When an authenticated user steps through the Wrapped story deck and exports the PNG summary card
  Then each slide displays its per-chapter Neon Cinema Aura mesh layered with a slide-matched blurred cached TMDB poster color-wash and WCAG AA vignette scrim, expressive graphics (Genre Aura polar radar, era timeline/format meters, and staggered 3-poster podium), prefers-reduced-motion compliance, and a matching taint-safe share card with 0 serious or critical Axe violations
```
