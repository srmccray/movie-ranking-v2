---
id: '0136'
title: "Filtered watchlist feed, derived watched status, random picker, and movie detail provenance API"
status: Complete
prs:
  - "#222"
created: 2026-12-27
persona: Sam
target_bc: library
dependencies:
  - TASK-0135
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0007
  - ADR-0017
  - ADR-0025
governing_prds:
  - PRD-0013
governing_stories:
  - US-0136
---

# TASK-0136: Filtered watchlist feed, derived watched status, random picker, and movie detail provenance API

## Summary
Deliver filtered Watchlist querying, random unwatched picking, and unified `MovieDetailResponseDTO` provenance (`<400` lines/file; lockfiles untouched):

1. **Filtered Watchlist Feed & Random Picker (`src/library/watchlist_queries.py`, `watchlist_schemas.py`, `watchlist_router.py`)**:
   - `GET /api/v1/library/watchlist` outer-joining `library_entries` on `(owner_id, movie_id)` to derive `is_watched`, `current_rating`, and `first_watched_at`, defaulting to `status=unwatched` (`unwatched | watched | all`), returning `unwatched_total` & `watched_total`, filtering by `q`, `genre_id`, `tag`, `recommended_by`, and sorting by `recent | oldest | tmdb_rating | runtime | title | year`.
   - `GET /api/v1/library/watchlist/pick` returning a random unwatched item matching active filters (`404` when empty).
2. **Unified Movie Detail Provenance (`src/library/detail_router.py`, `queries.py`, `schemas.py`)**:
   - Extend `GET /api/v1/library/movies/{movie_id}` to serve unwatched Watchlist movies (`entry_id=None`, `watch_count=0`, `0` TMDB calls) and attach `watchlist_id`, `recommended_at`, `recommended_by`, and `recommendation_notes` whenever present.

## Generative Property Invariants & Mutation Testing Scope
- Blackbox frontdoor HTTPX tests (`tests/test_watchlist_feed_and_detail.py`) verify derived watched/unwatched flips on watch create/delete, all filters/sorts, random picker, and owner isolation; existing Mutmut suite remains `>=80%`.

## Definition of Done
1. `tests/test_watchlist_feed_and_detail.py`, regenerated `web/openapi.json` & `schema.generated.ts`, and `web` typecheck/tests pass.
2. All preflight gates pass with zero `<400`-line warnings.
