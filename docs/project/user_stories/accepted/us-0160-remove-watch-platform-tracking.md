---
id: '0160'
title: "Streamline watch input and analytics by removing watch platform tracking"
status: Accepted
created: 2026-12-28
persona: "Quinn"
target_bc: "library"
feature: "FEAT-LIBR-160"
governing_prd: "PRD-0014"
scenarios:
  - "Watch composer, library cards, filters, exports, and analytics work cleanly without watch_platform"
---

# US-0160 — Streamline watch input and analytics by removing watch platform tracking

## Governing PRD
- [`PRD-0014: Rich Post-Watch Context, Standout Craft Chips, and Undated Historical Backfill`](../../product/accepted/prd-0014-rich-post-watch-context-and-historical-backfill.md)

## User Story

**As a** Quinn,
**I want** watch platform tracking removed from the movie watch composer, filters, exports, analytics, and persistence schema,
**So that** logging a watch stays fast and uncluttered with only `Theater | Home | Airplane` format, 8 craft chips, and undated backfill support.

## Acceptance Criteria

```gherkin
Scenario: Watch composer, library cards, filters, exports, and analytics work cleanly without watch_platform
  Given an authenticated owner logging or editing a watch with watch_format, standout_aspects, and has_exact_date
  When opening the LogWatchModal composer, filtering watched movies, exporting the vault, or viewing Analytics
  Then no platform picker, platform filter, or Platforms & Screenings card is shown while format, standout craft, and undated backfill continue working
```
