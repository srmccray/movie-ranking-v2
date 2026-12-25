---
id: '0126'
title: "Upgrade Wrapped Eras chrono-timeline and World Passport stamps and add Hall of Fame podium countdown finale"
status: Accepted
created: 2026-12-24
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WRAP-126"
governing_prd: "PRD-0012"
scenarios:
  - "Eras integrates World Passport language names inside the split layout with a non-distorting SVG chrono-timeline and staggered venue bars"
  - "Hall of Fame podium stages a #3 to #2 to #1 Bronze/Silver/Gold countdown with #1 starburst fanfare and centered Share CTA"
---

# US-0126 — Upgrade Wrapped Eras chrono-timeline and World Passport stamps and add Hall of Fame podium countdown finale

## Governing PRD
- [`PRD-0012: Year in Review (Wrapped)`](../../product/accepted/prd-0012-year-in-review-wrapped.md)

## User Story

**As a** Quinn,
**I want** the Eras chapter to draw a crisp non-distorting timeline with integrated full-name World Passport stamps and staggered venue bars, and the Hall of Fame finale to build suspense from #3 Bronze to #2 Silver to #1 Gold with a centered Share CTA,
**So that** the final two chapters deliver a polished, celebratory finish.

## Acceptance Criteria

```gherkin
Scenario: Eras integrates World Passport language names inside the split layout with a non-distorting SVG chrono-timeline and staggered venue bars
  Given a Wrapped report with era_span, format_breakdown, and world_passport
  When the Eras slide renders
  Then World Passport renders inside the left column with Intl.DisplayNames language names and an international meter
  And the Era Span SVG animates its track via stroke-dashoffset without squishing endpoint circles while format bars stagger sequentially

Scenario: Hall of Fame podium stages a #3 to #2 to #1 Bronze/Silver/Gold countdown with #1 starburst fanfare and centered Share CTA
  Given a Wrapped report with podium movies
  When the Podium slide renders
  Then #3 Bronze, #2 Silver, and #1 Gold pedestals grow upward in staggered countdown order
  And #1 displays a crown crest, radial starburst rays, gold foil sheen, and a centered Download Summary Card bar fading in on completion
```
