---
id: '0135'
title: "Watchlist domain aggregate, Alembic schema, catalog overlay, and CRUD API"
status: Complete
prs:
  - "#221"
created: 2026-12-27
persona: Sam
target_bc: library
dependencies:
  - TASK-0075
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0007
  - ADR-0009
  - ADR-0018
  - ADR-0025
governing_prds:
  - PRD-0013
governing_stories:
  - US-0135
---

# TASK-0135: Watchlist domain aggregate, Alembic schema, catalog overlay, and CRUD API

## Summary
Build the Watchlist domain, persistence, catalog search overlay, and CRUD API (`<400` lines/file; lockfiles untouched):

1. **Pure Domain (`src/library/watchlist_domain.py`)**:
   - `WatchlistEntryAggregate` with `recommended_at` (UTC), `recommended_by` (normalized via `normalize_watched_with`), `tags` (`normalize_entry_tags`), `notes` (`normalize_watch_notes`), `merge_recommendation` (`+1 Recommender` union), and `edit` partial updates.
2. **ORM, Migration & Webhook Purge (`watchlist_models.py`, `alembic/versions/0008_watchlist_entries.py`, `alembic/env.py`, `repository.py`)**:
   - `watchlist_entries` table (`UniqueConstraint("owner_id", "movie_id")`, `ix_watchlist_owner_rec_id`), `user.deleted` purge, and automatic Watchlist -> `LibraryEntry` tag carry-over when logging an initial watch.
3. **Catalog Overlay, Vocabulary & CRUD Router (`watchlist_repository.py`, `watchlist_schemas.py`, `watchlist_router.py`, `catalog/ports.py`, `catalog/router.py`, `queries.py`)**:
   - `POST /api/v1/library/watchlist` (`201` create, `200` merge, `409` if already watched), `PATCH /api/v1/library/watchlist/{id}`, `DELETE /api/v1/library/watchlist/{id}`, `on_watchlist` / `watchlist_id` overlay in `GET /api/v1/movies/search`, and pooled + Watchlist-scoped counts in `GET /api/v1/library/vocabulary`.

## Generative Property Invariants & Mutation Testing Scope
- **Hypothesis (`tests/test_watchlist_properties.py`)**: Aggregate normalization, idempotent `+1 Recommender` merge, and partial edit/note clearing invariants.
- **Mutmut**: Add `src/library/watchlist_domain.py` to `[tool.mutmut] only_mutate` (`>=80%` kill score).

## Definition of Done
1. Alembic round-trip, Hypothesis property suite, Mutmut (`>=80%`), and blackbox API tests (`tests/test_watchlist_api.py`) pass.
2. OpenAPI schema (`web/openapi.json` & `web/src/api/schema.generated.ts`) is regenerated and full preflight passes.
