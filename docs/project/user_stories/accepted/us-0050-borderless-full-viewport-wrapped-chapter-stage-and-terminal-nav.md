---
id: '0050'
title: "Experience Wrapped as a borderless full-viewport chapter stage with true stepped podium elevation, terminal Replay navigation, and clear disabled button styling"
status: Accepted
created: 2026-12-21
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-50"
governing_prd: "PRD-0012"
scenarios:
  - "Wrapped chapters bleed edge-to-edge across the viewport with widescreen layouts and true #1 podium elevation"
  - "First and final slides omit boundary Next/Previous buttons in favor of Replay and disabled buttons dim globally"
---

# US-0050 — Experience Wrapped as a borderless full-viewport chapter stage with true stepped podium elevation, terminal Replay navigation, and clear disabled button styling

## Governing PRD
- [`PRD-0012: Year in Review (Spotify Wrapped-Style Story Experience)`](../../product/accepted/prd-0012-year-in-review-wrapped.md)

## User Story

**As a** Quinn,
**I want** Wrapped to render as an edge-to-edge, borderless full-viewport chapter stage with a true stepped `#1` podium, boundary-aware navigation (`Replay` on the final slide instead of a dead `Next slide` button), and clear `.btn:disabled` styling,
**So that** the experience feels theatrical on both desktop monitors and phones without cramped card walls or misleading purple disabled buttons.

## Acceptance Criteria

```gherkin
Scenario: Wrapped chapters bleed edge-to-edge across the viewport with widescreen layouts and true #1 podium elevation
  Given an authenticated user opens the Wrapped tab with at least 3 ranked movies
  When each Wrapped chapter renders across desktop or mobile viewports
  Then the 3-layer Neon Cinema Aura and blurred TMDB poster wash bleed edge-to-edge across the viewport without a narrow 440px bordered box, chapter content expands cleanly up to widescreen stage widths, and the Hall of Fame podium displays large theatrical posters with #1 visibly higher than #2 and #3 regardless of title length
```

```gherkin
Scenario: First and final slides omit boundary Next/Previous buttons in favor of Replay and disabled buttons dim globally
  Given an authenticated user steps through the Wrapped chapter deck
  When the user is on slide 1 or the final slide (N / N)
  Then slide 1 hides "Previous slide", the final slide replaces "Next slide" with "Replay" (which returns to slide 1) alongside "Download Summary Card", and any disabled .btn renders visibly dimmed via global CSS rules
```
