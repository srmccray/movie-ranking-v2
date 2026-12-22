---
id: '0046'
title: "Track who I watched a movie with via lightweight companion pills in add, edit, and feed views"
status: Accepted
created: 2026-12-21
persona: "Sam"
target_bc: "library"
feature: "FEAT-LIBR-46"
governing_prd: "PRD-0010"
scenarios:
  - "Add and edit per-watch companion pills in Log-Watch Modal and inline watch card details"
  - "Display companion pills on watch feed tiles and MovieDetailDrawer and filter library by companion"
---

# US-0046 — Track who I watched a movie with via lightweight companion pills in add, edit, and feed views

## Governing PRD
- [`PRD-0010: Low-Friction Watch Enrichment, Tags, and Favorites`](../../product/accepted/prd-0010-low-friction-watch-enrichment-tags-and-favorites.md)

## User Story

**As a** Sam,
**I want** to record who I watched each movie with using lightweight tag-like companion pills inside the add and edit UI,
**So that** I remember the social context of each viewing (including different companions across rewatches) and filter my library by companion with minimal friction.

## Acceptance Criteria

```gherkin
Scenario: Add and edit per-watch companion pills in Log-Watch Modal and inline watch card details
  Given an authenticated user opens LogWatchModal or expands inline details on an existing watch tile
  When the user enters or taps companion pills in the "Watched with" field and saves
  Then POST /api/v1/library/watches or PATCH /api/v1/library/watches/{watch_id} persists normalized per-watch watched_with pills on WatchEvent without affecting other rewatches of the same movie
```

```gherkin
Scenario: Display companion pills on watch feed tiles and MovieDetailDrawer and filter library by companion
  Given watches have persisted watched_with companion pills
  When the user views the watch feed, opens MovieDetailDrawer, or selects a companion filter in LibraryFilterModal
  Then watch tiles and MovieDetailDrawer render distinct companion pills alongside tags, and GET /api/v1/library/watches?watched_with=<slug> filters to matching watches
```
