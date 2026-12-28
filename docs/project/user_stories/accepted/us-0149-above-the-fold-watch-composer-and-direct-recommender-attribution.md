---
id: '0149'
title: "Surface Watch Format, Favorite, quick companions above the fold in LogWatchModal and attribute Recommended by directly on watch log/edit"
status: Accepted
created: 2026-12-27
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-149"
governing_prd: "PRD-0010"
scenarios:
  - "LogWatchModal surfaces Format, Favorite, and frequent companion chips above the fold"
  - "Watch logging and editing can attribute Recommended by directly and offer Watchlist recommender companion carry-over"
---

# US-0149 — Surface Watch Format, Favorite, quick companions above the fold in LogWatchModal and attribute Recommended by directly on watch log/edit

## Governing PRD
- [`PRD-0010: Low-Friction Watch Enrichment, Tags, and Favorites`](../../product/accepted/prd-0010-low-friction-watch-enrichment-tags-and-favorites.md)

## User Story

**As a** Sam,
**I want** viewing format, favorite toggle, and top companion chips accessible immediately above the fold in LogWatchModal alongside direct Recommended by attribution,
**So that** theater viewings, companions, and friend recommendations are never missed during fast post-watch logging.

## Acceptance Criteria

```gherkin
Scenario: LogWatchModal surfaces Format, Favorite, and frequent companion chips above the fold
  Given a user opening LogWatchModal for a movie
  When the dialog opens without expanding Add details
  Then Watch Format buttons (Theater, Home, Airplane), Favorite toggle, and top frequent companion chips are immediately interactive

Scenario: Watch logging and editing can attribute Recommended by directly and offer Watchlist recommender companion carry-over
  Given a movie logged or edited with recommended_by names or logged from a Watchlist item
  When saving the watch
  Then Watchlist recommendation provenance syncs for Top Recommenders analytics and Watchlist-originated logs offer a 1-tap Watched with recommender chip
```
