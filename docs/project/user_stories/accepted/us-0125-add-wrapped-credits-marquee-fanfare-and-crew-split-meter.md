---
id: '0125'
title: "Add Wrapped Auteurs marquee fanfare and Crew split-meter, co-pilot spotlight, and solo tag layout"
status: Accepted
created: 2026-12-24
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WRAP-125"
governing_prd: "PRD-0012"
scenarios:
  - "Auteurs and Stars highlights top-billed #1 talent and fans each director's filmography after its row settles"
  - "Crew chapter renders an animated Crew vs Solo split meter, Top Co-Pilot spotlight, and centered solo fallback when no companions exist"
---

# US-0125 — Add Wrapped Auteurs marquee fanfare and Crew split-meter, co-pilot spotlight, and solo tag layout

## Governing PRD
- [`PRD-0012: Year in Review (Wrapped)`](../../product/accepted/prd-0012-year-in-review-wrapped.md)

## User Story

**As a** Quinn,
**I want** the Wrapped Auteurs & Stars chapter to spotlight #1 talent with row-then-fan filmography reveals, and the Crew & Tags chapter to show an animated Crew vs. Solo split meter, Top Co-Pilot spotlight, and balanced solo fallback,
**So that** both chapters feel theatrical and never leave an empty half-screen when only tags are logged.

## Acceptance Criteria

```gherkin
Scenario: Auteurs and Stars highlights top-billed #1 talent and fans each director's filmography after its row settles
  Given a Wrapped report with top_directors and top_cast
  When the Credits slide renders
  Then the #1 director and #1 cast card carry top-billed marquee styling
  And each director's poster mini-stack fans out after its row stagger index completes

Scenario: Crew chapter renders an animated Crew vs Solo split meter, Top Co-Pilot spotlight, and centered solo fallback when no companions exist
  Given a Wrapped report with a crew chapter
  When the Crew slide renders with companions
  Then an animated dual-ended Crew vs Solo meter displays percentages and companions stagger in below a Top Co-Pilot spotlight
  When the Crew slide renders with zero companions and non-empty top_tags
  Then it uses a centered showcase layout with animated tag pills and zero empty right-column gap
```
