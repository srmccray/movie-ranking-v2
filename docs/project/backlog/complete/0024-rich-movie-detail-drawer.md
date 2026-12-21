---
id: '0024'
title: "Rich movie detail drawer and chronological watch sheet"
status: Complete
prs:
  - "#34"
created: 2026-12-21
persona: Quinn
target_bc: library
dependencies:
  - TASK-0023
governing_adrs:
  - ADR-0017
  - ADR-0021
  - ADR-0025
governing_prds:
  - PRD-0002
governing_stories:
  - US-0029
---

# TASK-0024: Rich movie detail drawer and chronological watch sheet

## Summary
Add `GET /api/v1/library/movies/{movie_id}` returning cached `MovieModel` metadata (`backdrop_url`, `tagline`, `overview`, `director`, `top_cast`, `runtime_minutes`, `budget`, `revenue`, `imdb_id`, `genres`) alongside all chronological `WatchEvent` records for the authenticated owner strictly from Postgres (`0` outbound `MovieMetadataPort` / TMDB requests). Also short-circuit `POST /api/v1/library/watches` to reuse an existing `MovieModel` row from Postgres whenever rich metadata (`runtime_minutes`, `director`, `overview`) is already populated, and build an accessible `<MovieDetailDrawer />` (`role="dialog"`, `Escape` close, focus restoration, mobile bottom-sheet / desktop slide-over) with session-level client memoization (invalidated on watch add/edit/delete for that movie).

## Mutation & Property Scope
Backend `pytest` owner-isolation and spy `MovieMetadataPort` call-count assertions (verifying `0` `get_movie` calls on detail drawer reads and on rewatches of already-enriched movies), plus Vitest and Playwright E2E keyboard/Axe dialog verification.

## Definition of Done
1. `GET /api/v1/library/movies/{movie_id}` serves cached TMDB metadata and full watch history strictly from Postgres with `0` outbound `MovieMetadataPort` / TMDB calls.
2. `POST /api/v1/library/watches` skips `MovieMetadataPort.get_movie(tmdb_id)` when `MovieModel` already exists in Postgres with rich metadata populated.
3. Clicking or pressing Enter on a `MovieCard` poster or title opens `<MovieDetailDrawer />` with session-level client memoization (invalidated only when a watch on that movie is added, edited, or deleted).
4. Pressing `Escape` or clicking close dismisses the drawer, restores focus, and passes Axe WCAG 2.1 AA dialog checks.
