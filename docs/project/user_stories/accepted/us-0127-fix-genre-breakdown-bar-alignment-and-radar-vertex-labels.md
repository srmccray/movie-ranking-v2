---
id: '0127'
title: "Fix Genre Breakdown bar-track column alignment and Science Fiction radar vertex positioning"
status: Accepted
created: 2026-12-24
persona: "Quinn"
target_bc: "web"
feature: "FEAT-ANAL-127"
governing_prd: "PRD-0003"
scenarios:
  - "All Genre Breakdown horizontal bar tracks share identical left and right column edges"
  - "Science Fiction radar vertex renders compactly outward without crowding the hexagon while keeping full accessible names"
---

# US-0127 — Fix Genre Breakdown bar-track column alignment and Science Fiction radar vertex positioning

## Governing PRD
- [`PRD-0003: Viewing Analytics`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Quinn,
**I want** the Genre Breakdown horizontal bar tracks to start and end on uniform vertical column lines and the radar vertex labels (especially Science Fiction) to anchor outward without wrapping awkwardly into the hexagon,
**So that** genre counts are visually comparable at a glance across mobile and desktop viewports.

## Acceptance Criteria

```gherkin
Scenario: All Genre Breakdown horizontal bar tracks share identical left and right column edges
  Given Genre Breakdown displays Science Fiction alongside shorter genre names
  When the bar list renders
  Then .genre-bar-btn uses a fixed label track and fixed tabular-nums meta track so every .bar-track aligns vertically

Scenario: Science Fiction radar vertex renders compactly outward without crowding the hexagon while keeping full accessible names
  Given Science Fiction is one of the six radar axes
  When GenreRadarChart renders
  Then the radar vertex displays Sci-Fi anchored outward by its quadrant position while preserving Inspect Science Fiction films aria-label and Science Fiction in the bar list and sr-only table
```
