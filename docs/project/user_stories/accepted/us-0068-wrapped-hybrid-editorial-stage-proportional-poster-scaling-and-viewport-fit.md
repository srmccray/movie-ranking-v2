---
id: '0068'
title: "Scale and balance all 10 Wrapped chapters with viewport-locked vertical centering, editorial poster sizing, hybrid centered showcase layouts, and active chapter atmospheres"
status: Accepted
created: 2026-12-22
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-68"
governing_prd: "PRD-0012"
scenarios:
  - "Wrapped stage fits a single screen with vertically centered chapter bodies and zero lower dead space"
  - "Focused showcase chapters render centered large posters and active slide radial atmospheres"
  - "Data-rich 2-column Wrapped chapters scale typography, charts, and posters proportionally"
---

# US-0068 — Scale and balance all 10 Wrapped chapters with viewport-locked vertical centering, editorial poster sizing, hybrid centered showcase layouts, and active chapter atmospheres

## Governing PRD
- [`PRD-0012: Year in Review (Wrapped)`](../../product/accepted/prd-0012-year-in-review-wrapped.md)

## User Story

**As a** Quinn,
**I want** every Wrapped chapter to fit cleanly within a single viewport with vertically centered composition, editorial-scale posters and typography, centered showcase cards for Hits/Duds/Hot Takes, and active radial atmospheres across all 10 slides,
**So that** Wrapped feels like a balanced full-screen editorial experience rather than sparse thumbnails pinned at the top of a tall box.

## Acceptance Criteria

```gherkin
Scenario: Wrapped stage fits a single screen with vertically centered chapter bodies and zero lower dead space
  Given a user opens any of the 10 Wrapped chapters on desktop or mobile
  When the stage renders
  Then .wrapped-story-card frames the progress bar, centered .wrapped-slide-body, and bottom navigation controls within one viewport without pushing controls below the fold

Scenario: Focused showcase chapters render centered large posters and active slide radial atmospheres
  Given a user views Hits, Duds, or Hot Takes in Wrapped
  When the chapter renders
  Then Hits and Duds render centered count-adaptive posters (168x252px for 1-2 films, 140x210px for 3-4, 118x177px for 5-6) with 2-line captions, Hot Takes renders side-by-side 124x186px Versus cards, and .wrapped-story-card[data-slide="..."] applies custom radial color atmospheres across rhythm, hits, duds, hot_takes, and crew

Scenario: Data-rich 2-column Wrapped chapters scale typography, charts, and posters proportionally
  Given a user views Opening, Rhythm, Genres, Credits, Crew, or Eras
  When the chapter renders on desktop
  Then hero headings scale to editorial Wrapped proportions alongside a 220px Genre Aura radar, 104x156px fanned genre triptych, 52x78px genre row thumbnails, 168px-tall 7-day Rhythm bars, and 88x132px-108x162px feature posters
```
