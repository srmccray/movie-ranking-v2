---
id: '0012'
title: Year in Review (Wrapped)
status: Accepted
created: 2026-12-21
target_persona: Sam
component: analytics
---

# PRD-0012 — Year in Review (Wrapped)

## Who this is for

- **Sam**: An end-of-year Spotify Wrapped–inspired interactive retrospective celebrating a year (or all-time) of movie watching.

## What the person cannot do today

- Sam has rolling-year heatmaps and totals, but no narrative, celebratory year-by-year retrospective highlighting hours watched, top directors/cast, genre aura, era span, or a shareable summary card.

## What good looks like

1. **Zero-Extra-Scraping Backend Aggregator**: `GET /api/v1/analytics/wrapped/{year}` (supporting specific years like `2026`, `2025`, `all` scope, and available-year discovery) computed purely from `watch_events`, `library_entries`, and cached `movies` metadata.
2. **Spotify Wrapped–Style `9:16` Story-Card Deck**: Segmented top progress bar, tap/swipe/arrow-key (`←`/`→`) navigation, and `prefers-reduced-motion` compliance covering:
   - **Opening Reel**: Total films, rewatches, hours watched, busiest month, and longest streak.
   - **Genre Aura**: Mini spiderweb silhouette + deterministic **Cinephile Archetype** title.
   - **Auteur & Cast Power**: Top directors and most-watched actors (`top_cast`).
   - **Time Traveler & Superlatives**: Oldest vs. newest release year span, Biggest Blockbuster vs. Hidden Gem, and Watch Format split (`theater`, `imax`, `streaming`, etc.).
   - **Hall of Fame & Share Card**: 5-Star / `♥` Favorites poster podium + 1-tap local HTML5 `<canvas>` PNG summary card download (`ADR-0026`).

## What this does not do

- Server-side image rendering, public profile URLs, or live TMDB API calls during Wrapped generation.

## Checkable Outcomes

1. `GET /api/v1/analytics/wrapped/{year}` returns accurate deterministic aggregates for seeded years and handles empty years gracefully.
2. Story-card deck navigates cleanly via click/tap and keyboard arrows and respects `prefers-reduced-motion`.
3. Activating `"Download Summary Card"` generates a client-side PNG image via `<canvas>` without network calls.

## Linked User Stories

- [`US-0032`: Explore Spotify Wrapped-style year in review](../../user_stories/accepted/us-0032-explore-spotify-wrapped-style-year-in-review.md)

## Implementing Backlog Tasks

- [`TASK-0027`: Spotify Wrapped-style year in review experience](../../backlog/proposed/0027-spotify-wrapped-year-in-review-experience.md)
