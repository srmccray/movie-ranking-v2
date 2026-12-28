---
id: '0143'
title: "Align Watchlist Detailed Feed card hierarchy and fix clipped input focus/hover rings and accordion popovers"
status: Accepted
created: 2026-12-27
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-143"
governing_prd: "PRD-0013"
scenarios:
  - "Watchlist Detailed Feed card matches MovieCard inline details hierarchy and inset enrichment panel"
  - "Focused inputs and floating token suggestion menus render cleanly without accordion overflow clipping"
---

# US-0143 — Align Watchlist Detailed Feed card hierarchy and fix clipped input focus/hover rings and accordion popovers

## Governing PRD
- [`PRD-0013: Watchlist and Recommendations`](../../product/accepted/prd-0013-watchlist-and-recommendations.md)

## User Story

**As a** Quinn,
**I want** Watchlist Detailed Feed cards to mirror MovieCard's inline details hierarchy and render crisp, unclipped focus rings and suggestion menus,
**So that** inline editing is visually calm and free of clipped borders or double hover/focus lines.

## Acceptance Criteria

```gherkin
Scenario: Watchlist Detailed Feed card matches MovieCard inline details hierarchy and inset enrichment panel
  Given a WatchlistCard in Detailed Feed mode
  When toggling details open and closed
  Then + Details / Edit details / Close details uses a link button inline with WatchPillsRow
  And notes hide while the inset .enrichment-panel editor is open

Scenario: Focused inputs and floating token suggestion menus render cleanly without accordion overflow clipping
  Given an open Watchlist or Movies inline details accordion
  When focusing or hovering Recommended by or Tags inputs and typing a matching token
  Then the focus ring renders crisply without left/right edge clipping or double lines
  And floating token suggestion menus remain visible above neighboring controls
```
