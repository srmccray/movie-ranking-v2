---
id: '0049'
title: "Immediately reflect saved companions and tags on watch tiles and select existing people or tags via quick-tap chips and type-ahead combobox"
status: Accepted
created: 2026-12-21
persona: "Sam"
target_bc: "library"
feature: "FEAT-LIBR-49"
governing_prd: "PRD-0010"
scenarios:
  - "Saving watched_with companions or tags updates feed tiles immediately with server-normalized values"
  - "Tokenized pill combobox and quick-tap chips reuse existing watched_with people and tags in add, edit, and filter modals"
---

# US-0049 — Immediately reflect saved companions and tags on watch tiles and select existing people or tags via quick-tap chips and type-ahead combobox

## Governing PRD
- [`PRD-0010: Low-Friction Watch Enrichment, Tags, and Favorites`](../../product/accepted/prd-0010-low-friction-watch-enrichment-tags-and-favorites.md)

## User Story

**As a** Sam,
**I want** inline edits to `"Watched with"` companions and `tags` to render on watch tiles immediately after saving—without needing a page refresh—and to pick previously used people or tags via 1-tap quick chips and type-ahead autocomplete across add, edit, and filter views,
**So that** tagging and companion tracking feel instant and effortless instead of repetitive typing.

## Acceptance Criteria

```gherkin
Scenario: Saving watched_with companions or tags updates feed tiles immediately with server-normalized values
  Given an authenticated user edits watched_with companions or tags inline on an existing watch tile
  When the user clicks Save Details
  Then patchWatchOptimistically immediately projects watched_with and tags onto the feed tile and reconciles the watch tile (and sibling rewatch tiles sharing entry_id for tags) with the authoritative LibraryEntry returned by PATCH /api/v1/library/watches/{watch_id} without requiring a page reload
```

```gherkin
Scenario: Tokenized pill combobox and quick-tap chips reuse existing watched_with people and tags in add, edit, and filter modals
  Given the user has existing watched_with companions and tags stored in their library
  When the user opens LogWatchModal, expands inline MovieCardDetails, or opens LibraryFilterModal
  Then GET /api/v1/library/vocabulary returns the owner's distinct companions and tags sorted by frequency, WatchEnrichmentFields renders Pattern A (removable selected pills, top quick-tap unselected chips, and type-ahead autocomplete supporting Enter/comma/tap), and LibraryFilterModal offers 1-tap clickable companion and tag filter pills
```
