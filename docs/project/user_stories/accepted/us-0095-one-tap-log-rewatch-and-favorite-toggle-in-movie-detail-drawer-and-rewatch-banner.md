---
id: '0095'
title: "Log a rewatch or toggle Favorite directly from MovieDetailDrawer and RewatchPickBanner without re-searching TMDB"
status: Accepted
created: 2026-12-23
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-95"
governing_prd: "PRD-0002"
scenarios:
  - "Activating Log Rewatch inside MovieDetailDrawer or RewatchPickBanner opens LogWatchModal pre-populated with that film"
  - "Toggling Favorite inside MovieDetailDrawer updates both the open drawer and underlying library feed"
  - "Saving a rewatch from MovieDetailDrawer refreshes the library feed and cached movie detail history"
---

# US-0095 — Log a rewatch or toggle Favorite directly from MovieDetailDrawer and RewatchPickBanner without re-searching TMDB

## Governing PRD
- [`PRD-0002: Watch Log, Ratings, and Rewatch History`](../../product/accepted/prd-0002-watch-log-and-ratings.md)

## User Story

**As a** Sam,
**I want** one-tap `Log Rewatch` and interactive `Favorite` controls inside `MovieDetailDrawer` and `RewatchPickBanner`,
**So that** I can log another viewing or favorite a film directly from Poster Wall, Analytics, or a rewatch suggestion without re-typing its title.

## Acceptance Criteria

```gherkin
Scenario: Activating Log Rewatch inside MovieDetailDrawer or RewatchPickBanner opens LogWatchModal pre-populated with that film
  Given the user opens MovieDetailDrawer or receives a RewatchPickBanner suggestion
  When clicking Log Rewatch
  Then LogWatchModal opens pre-populated with that movie's tmdb_id, title, year, poster, and watch_count

Scenario: Toggling Favorite inside MovieDetailDrawer updates both the open drawer and underlying library feed
  Given MovieDetailDrawer is open for a watched film
  When clicking the Favorite toggle inside the drawer
  Then the favorite state updates optimistically in the drawer and reconciles with the library feed

Scenario: Saving a rewatch from MovieDetailDrawer refreshes the library feed and cached movie detail history
  Given the user submits LogWatchModal launched from MovieDetailDrawer
  When the watch is saved
  Then the library feed refreshes and MovieDetailDrawer displays the newly appended watch event
```
