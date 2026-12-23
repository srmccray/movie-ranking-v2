---
id: '0106'
title: "Preserve GenreRadarChart label centering on press so clicks reliably open the genre drilldown flyout"
status: Accepted
created: 2026-12-23
persona: "Sam"
target_bc: "web"
feature: "FEAT-ANAL-106"
governing_prd: "PRD-0003"
scenarios:
  - "Pressing an interactive genre label on GenreRadarChart preserves translate(-50%, -50%) centering and opens the drilldown flyout"
  - "Playwright pointer clicks on GenreRadarChart labels open the genre breakdown without coordinate jumps"
---

# US-0106 — Preserve GenreRadarChart label centering on press so clicks reliably open the genre drilldown flyout

## Governing PRD
- [`PRD-0003: Viewing Analytics`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Sam,
**I want** interactive labels and vertices on `GenreRadarChart` to preserve `translate(-50%, -50%)` centering across `:active` press states,
**So that** clicking a genre on the spider chart never jumps down-right and opens the genre drilldown flyout every time.

## Acceptance Criteria

```gherkin
Scenario: Pressing an interactive genre label on GenreRadarChart preserves translate(-50%, -50%) centering and opens the drilldown flyout
  Given Sam is on Analytics viewing GenreRadarChart
  When Sam presses and clicks an interactive .genre-radar-label button
  Then :active retains translate(-50%, -50%) scale(0.96) and triggers onSelectGenre to open AnalyticsDrilldownDrawer

Scenario: Playwright pointer clicks on GenreRadarChart labels open the genre breakdown without coordinate jumps
  Given Playwright renders Analytics with watched genres
  When Playwright performs a real pointer click on .genre-radar-labels .genre-radar-label.is-interactive
  Then the matching genre drilldown dialog opens cleanly
```
