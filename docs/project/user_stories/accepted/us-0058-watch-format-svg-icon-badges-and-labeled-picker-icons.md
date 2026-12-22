---
id: '0058'
title: "Represent watch formats with accessible House, Cinema Ticket, and Airplane SVG icon badges on cards/detail views and icon+text labels in pickers and charts"
status: Accepted
created: 2026-12-22
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-58"
governing_prd: "PRD-0010"
scenarios:
  - "Detailed Feed cards, Movie Detail Drawer watch rows, and Compact List rows render accessible icon-only watch format badges with hover/focus tooltips"
  - "Format picker chips, Analytics Venue Formats, and Wrapped Viewing Venues pair watch format icons alongside text labels"
---

# US-0058 — Represent watch formats with accessible House, Cinema Ticket, and Airplane SVG icon badges on cards/detail views and icon+text labels in pickers and charts

## Governing PRD
- [`PRD-0010: Low-Friction Watch Enrichment, Tags, and Favorites`](../../product/accepted/prd-0010-low-friction-watch-enrichment-tags-and-favorites.md)

## User Story

**As a** Quinn,
**I want** `home`, `theater`, and `airplane` viewing formats to render as crisp, theme-aware **House**, **Perforated Cinema Ticket**, and **Airplane** SVG icon badges on watch cards and detail rows while pairing icons with text labels in pickers and analytics charts,
**So that** watch cards stay visually compact and scannable without raw lowercase text clutter while remaining self-teaching and screen-reader accessible.

## Acceptance Criteria

```gherkin
Scenario: Detailed Feed cards, Movie Detail Drawer watch rows, and Compact List rows render accessible icon-only watch format badges with hover/focus tooltips
  Given a logged watch has watch_format set to "home", "theater", or "airplane"
  When the watch renders on a Detailed Feed card (MovieCardDetails), in MovieDetailDrawer watch history, or in a Compact List row
  Then it renders the corresponding inline monochrome SVG icon (House for home, Perforated Cinema Ticket for theater, Airplane for airplane) without raw lowercase text
  And the badge exposes role="img" with an accessible aria-label ("Watched at Home", "Watched in Theater", or "Watched on Airplane") and a hover/focus tooltip ("Home", "Theater", or "Airplane")

Scenario: Format picker chips, Analytics Venue Formats, and Wrapped Viewing Venues pair watch format icons alongside text labels
  Given a user opens the Add/Edit format picker, Analytics Venue Formats, or Wrapped Viewing Venues
  When the three watch formats ("Theater", "Home", "Airplane") render
  Then each format pairs its decorative SVG icon alongside its readable capitalized text label
```
