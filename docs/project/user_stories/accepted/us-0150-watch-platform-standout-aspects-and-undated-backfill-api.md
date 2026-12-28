---
id: '0150'
title: "Persist watch platform, standout craft aspects, and undated backfill flag via API"
status: Accepted
created: 2026-12-27
persona: "Sam"
target_bc: "library"
feature: "FEAT-LIBR-150"
governing_prd: "PRD-0014"
scenarios:
  - "Watches persist watch_platform, validated standout_aspects, and has_exact_date and support filtering"
---

# US-0150 — Persist watch platform, standout craft aspects, and undated backfill flag via API

## Governing PRD
- [`PRD-0014: Rich Post-Watch Context, Standout Craft Chips, and Undated Historical Backfill`](../../product/accepted/prd-0014-rich-post-watch-context-and-historical-backfill.md)

## User Story

**As a** Sam,
**I want** watch events to store optional watch_platform, curated standout_aspects, and has_exact_date with filter and vocabulary support,
**So that** I can capture how I watched a film, what stood out, and backfill older watches without fake dates.

## Acceptance Criteria

```gherkin
Scenario: Watches persist watch_platform, validated standout_aspects, and has_exact_date and support filtering
  Given an authenticated owner in the library API
  When logging or patching a watch with watch_platform="IMAX", standout_aspects=["visuals", "score"], and has_exact_date=false
  Then the watch stores those values, GET /api/v1/library/vocabulary lists platform counts, and GET /api/v1/library/watches filters by them
```
