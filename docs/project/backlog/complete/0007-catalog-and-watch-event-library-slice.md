---
id: '0007'
title: "Catalog port & WatchEvent library backend slice"
status: Complete
prs:
  - "#5"
created: 2026-12-20
persona: Sam
target_bc: library
dependencies:
  - TASK-0004
governing_adrs:
  - ADR-0014
  - ADR-0017
  - ADR-0021
  - ADR-0025
governing_prds:
  - PRD-0002
governing_stories:
  - US-0003
  - US-0004
  - US-0012
---

# TASK-0007: Catalog port & WatchEvent library backend slice

## Summary
Implement `src/catalog` (`MovieMetadataPort`, deterministic fixture-backed fake TMDB adapter + production `httpx` TMDB v3 adapter, `movies` table, `GET /api/v1/movies/search`) and `src/library` (`LibraryEntryAggregate` & `WatchEvent` domain model with `watched_at` + `1–5` rating + rewatches, `library_entries` & `watch_events` tables in Alembic `0002`, `user.deleted` purge handler, and `/api/v1/library*` endpoints).

## Mutation & Property Scope
`src/library/domain.py` (Hypothesis properties + >=80% Mutmut kill score).

## Definition of Done
1. Search returns fixture/TMDB movies enriched with caller's existing library status.
2. Logging a watch creates `LibraryEntry` + `WatchEvent`; rewatches append a watch without overwriting earlier dates/ratings; `PATCH` edits a specific watch without increasing watch count.
3. `user.deleted` webhook removes all `watch_events` and `library_entries` for that `OwnerId`.
4. Hypothesis property tests cover `src/library/domain.py`; frontdoor `pytest-bdd` scenarios cover `US-0003`, `US-0004`, `US-0012`.
