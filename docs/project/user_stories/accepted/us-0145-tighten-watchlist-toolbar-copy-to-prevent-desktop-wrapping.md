---
id: '0145'
title: "Tighten Watchlist toolbar headings and sort labels to prevent desktop wrapping"
status: Accepted
created: 2026-12-27
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-145"
governing_prd: "PRD-0013"
scenarios:
  - "Watchlist toolbar uses concise Movies-matched headings and sort labels that fit on one desktop row"
---

# US-0145 — Tighten Watchlist toolbar headings and sort labels to prevent desktop wrapping

## Governing PRD
- [`PRD-0013: Watchlist and Recommendations`](../../product/accepted/prd-0013-watchlist-and-recommendations.md)

## User Story

**As a** Quinn,
**I want** the Watchlist section headings and Sort by options to use concise labels matching Movies,
**So that** the Watchlist heading and toolbar controls fit on a single horizontal row on desktop without wrapping onto two lines.

## Acceptance Criteria

```gherkin
Scenario: Watchlist toolbar uses concise Movies-matched headings and sort labels that fit on one desktop row
  Given the WatchlistView with saved recommendations on a desktop viewport
  When inspecting WatchlistToolbar across status tabs, active filters, and sort modes
  Then the default unwatched heading reads "Recently Added" and updates concisely across sort and status states
  And the section heading and right-hand toolbar controls sit on a single horizontal row without wrapping
```
