---
id: '0030'
title: "Enrich watches with notes, format, tags, favorites and rewatchability"
status: Accepted
created: 2026-12-21
persona: "Sam"
target_bc: "library"
feature: "FEAT-LIBR-30"
governing_prd: "PRD-0010"
scenarios:
  - "Default quick-add logs a watch in two taps without requiring optional enrichment fields"
  - "Progressive disclosure captures notes, watch format, tags, favorite heart, and would-not-rewatch"
---

# US-0030 — Enrich watches with notes, format, tags, favorites and rewatchability

## Governing PRD
- [`PRD-0010: Low-Friction Watch Enrichment, Tags, and Favorites`](../../product/accepted/prd-0010-low-friction-watch-enrichment-tags-and-favorites.md)

## User Story

**As a** Sam,
**I want** optional low-friction fields for watch notes, `would_not_rewatch` ("One & Done"), watch format, tags, and `♥` favorite status,
**So that** I can capture rich context when I feel like it while keeping normal logging ultra-fast.

## Acceptance Criteria

```gherkin
Scenario: Default quick-add logs a watch in two taps without requiring optional enrichment fields
  Given an authenticated user selects a movie from autocomplete
  When the user picks a 1 to 5 star rating and clicks Save Watch without expanding "+ Add details"
  Then POST /api/v1/library/watches succeeds with the standard rating and watched_at payload
```

```gherkin
Scenario: Progressive disclosure captures notes, watch format, tags, favorite heart, and would-not-rewatch
  Given the user expands "+ Add details" on quick-add or edits a watch card or detail drawer
  When the user sets notes, watch_format="theater", would_not_rewatch=true, is_favorite=true, or tags=["comfort-movie"]
  Then the watch and library entry persist those fields and GET /api/v1/library/rewatch-pick excludes entries marked would_not_rewatch
```
