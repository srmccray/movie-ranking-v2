---
id: '0123'
title: "Add bespoke Wrapped showcase choreography for 5-Star Hits, Rough Cuts, and Contrarian chapters"
status: Accepted
created: 2026-12-24
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WRAP-123"
governing_prd: "PRD-0012"
scenarios:
  - "Five-Star Hits ignites five gold stars sequentially and sweeps a foil sheen across each hit poster"
  - "Rough Cuts extinguishes stars down to crimson embers, drains poster color, and stamps a cutting-room badge"
  - "Contrarian sweeps a center-zero calibration gauge, pulses a VS medallion, and animates You vs TMDB bars"
---

# US-0123 — Add bespoke Wrapped showcase choreography for 5-Star Hits, Rough Cuts, and Contrarian chapters

## Governing PRD
- [`PRD-0012: Year in Review (Wrapped)`](../../product/accepted/prd-0012-year-in-review-wrapped.md)

## User Story

**As a** Quinn,
**I want** the 5-Star Hits, Rough Cuts (1-Star / tough watches), and Contrarian (Hot Takes) chapters to each have distinct, expressive CSS/SVG choreography,
**So that** triumphs, duds, and critic disagreements feel unmistakably different and celebratory.

## Acceptance Criteria

```gherkin
Scenario: Five-Star Hits ignites five gold stars sequentially and sweeps a foil sheen across each hit poster
  Given a Wrapped report with a non-empty hits chapter
  When the Hits slide renders
  Then five SVG stars ignite sequentially 1 through 5 while five_star_count and hit_rate_pct count up
  And each hit poster reveals in place with a gold border glow and a one-pass diagonal foil sheen

Scenario: Rough Cuts extinguishes stars down to crimson embers, drains poster color, and stamps a cutting-room badge
  Given a Wrapped report with a duds chapter in one_star or tough_watches mode
  When the Duds slide renders
  Then a five-star row extinguishes leaving 1 ember for one_star or 2 embers for tough_watches
  And posters drain into a desaturated crimson cutting-table finish alongside a wasted-hours timecode pill and spring stamp

Scenario: Contrarian sweeps a center-zero calibration gauge, pulses a VS medallion, and animates You vs TMDB bars
  Given a Wrapped report with a hot_takes chapter
  When the Hot Takes slide renders
  Then a center-zero calibration gauge sweeps from 0 toward mean_delta
  And Biggest Champion and Toughest Hot Take frame a pulsing VS medallion with animated You vs TMDB comparison bars
```
