---
id: '0122'
title: "Enlarge Wrapped Genre Aura poster triptych fanout and slow down genre rank-list cascade"
status: Accepted
created: 2026-12-24
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WRAP-122"
governing_prd: "PRD-0012"
scenarios:
  - "Genre Aura triptych renders larger medium posters that fan out distinctly from a center deck"
  - "Genre Aura rank-list rows cascade in noticeably slower than other chapter lists"
---

# US-0122 — Enlarge Wrapped Genre Aura poster triptych fanout and slow down genre rank-list cascade

## Governing PRD
- [`PRD-0012: Year in Review (Wrapped)`](../../product/accepted/prd-0012-year-in-review-wrapped.md)

## User Story

**As a** Quinn,
**I want** the Genre Aura poster triptych to render larger posters that fan out into a wider, more distinct arc while the genre list cascades in at a slower pace,
**So that** the user's top genre films stand out dramatically and each ranked genre has room to breathe.

## Acceptance Criteria

```gherkin
Scenario: Genre Aura triptych renders larger medium posters that fan out distinctly from a center deck
  Given a Wrapped report with top_genre_posters
  When the Genre Aura slide renders
  Then the triptych uses medium PosterArtwork frames decoupled from the director mini-stack
  And the three cards fan out from a stacked center position into a +/-15 degree arc with staggered timing

Scenario: Genre Aura rank-list rows cascade in noticeably slower than other chapter lists
  Given a Wrapped report with ranked genres
  When the Genre Aura slide renders
  Then each .wrapped-rank-row on data-slide="genres" animates over 480ms with a 165ms per-row stagger
```
