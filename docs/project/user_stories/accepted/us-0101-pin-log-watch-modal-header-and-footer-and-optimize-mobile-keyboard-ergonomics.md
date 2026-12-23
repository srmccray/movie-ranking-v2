---
id: '0101'
title: "Pin LogWatchModal header and Save Watch footer around an independently scrollable body with compact mobile header and keyboard-safe scrolling"
status: Accepted
created: 2026-12-23
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-101"
governing_prd: "PRD-0011"
scenarios:
  - "LogWatchModal keeps header and Cancel / Save Watch footer pinned while expanded enrichment details scroll independently"
  - "Mobile viewports compact the LogWatchModal movie header poster so rating and date controls stay immediately reachable"
  - "Focusing enrichment inputs inside LogWatchModal scrolls the active field cleanly into view above the pinned footer"
---

# US-0101 — Pin LogWatchModal header and Save Watch footer around an independently scrollable body with compact mobile header and keyboard-safe scrolling

## Governing PRD
- [`PRD-0011: Responsive Cinema UI & Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Quinn,
**I want** `LogWatchModal` to pin its movie header and `Cancel` / `Save Watch` footer around an independently scrollable form body with a compact mobile header,
**So that** expanding `+ Add details` or opening a virtual keyboard on mobile never hides `Save Watch` or pushes form fields out of reach.

## Acceptance Criteria

```gherkin
Scenario: LogWatchModal keeps header and Cancel / Save Watch footer pinned while expanded enrichment details scroll independently
  Given the user opens LogWatchModal and expands + Add details
  When enrichment fields exceed the available modal height
  Then .log-watch-header and .log-watch-footer remain pinned while only .log-watch-body scrolls

Scenario: Mobile viewports compact the LogWatchModal movie header poster so rating and date controls stay immediately reachable
  Given a mobile viewport <= 767px
  When LogWatchModal opens
  Then the header poster compacts to 48x72 within an 88dvh bottom sheet with safe-area bottom padding so Your Rating and Watch Date sit immediately above the fold

Scenario: Focusing enrichment inputs inside LogWatchModal scrolls the active field cleanly into view above the pinned footer
  Given LogWatchModal has expanded enrichment inputs on desktop or mobile
  When the user focuses Watched with, Tags, or Watch notes inside .log-watch-body
  Then the focused input scrolls cleanly into view above the pinned footer
```
