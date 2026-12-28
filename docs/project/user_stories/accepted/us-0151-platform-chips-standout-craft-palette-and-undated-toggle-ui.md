---
id: '0151'
title: "Capture platform chips, 8-chip standout palette, and undated backfill toggle across composer and feed UI"
status: Accepted
created: 2026-12-27
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-151"
governing_prd: "PRD-0014"
scenarios:
  - "User selects contextual platform chips, 8-chip standout craft pills, and Seen previously toggle across composer and feed views"
---

# US-0151 — Capture platform chips, 8-chip standout palette, and undated backfill toggle across composer and feed UI

## Governing PRD
- [`PRD-0014: Rich Post-Watch Context, Standout Craft Chips, and Undated Historical Backfill`](../../product/accepted/prd-0014-rich-post-watch-context-and-historical-backfill.md)

## User Story

**As a** Quinn,
**I want** contextual platform chips, the 8-chip What Stood Out? palette, and the Seen previously toggle cleanly integrated across LogWatchModal, feed cards, compact rows, bulk edits, and filters,
**So that** capturing rich viewing context stays 1-tap fast and clutter-free.

## Acceptance Criteria

```gherkin
Scenario: User selects contextual platform chips, 8-chip standout craft pills, and Seen previously toggle across composer and feed views
  Given LogWatchModal, MovieCard, CompactWatchRow, BulkWatchActionBar, and LibraryFilterFlyout
  When choosing Home or Theater platform chips, toggling standout craft aspects, or marking Seen previously (no exact date)
  Then changes save through the library API, display badges on cards, and filter accurately in Movies
```
