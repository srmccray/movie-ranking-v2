---
id: '0012'
title: "Rich TMDB metadata & live-enriched v1 migration"
status: Complete
prs:
  - "#13"
created: 2026-12-20
persona: Sam
target_bc: catalog
dependencies:
  - TASK-0007
  - TASK-0006
governing_adrs:
  - ADR-0018
  - ADR-0021
  - ADR-0023
  - ADR-0025
governing_prds:
  - PRD-0002
  - PRD-0005
governing_stories:
  - US-0015
  - US-0017
---

# TASK-0012: Rich TMDB metadata & live-enriched v1 migration

## Summary
Expand `CatalogMovie` and Alembic `0003` (`movies` table) to persist full TMDB details and credits (`vote_count`, `overview`, `tagline`, `backdrop_url`, `imdb_id`, `budget`, `revenue`, `director`, `top_cast`) via `/movie/{tmdb_id}?append_to_response=credits` with non-destructive merging (`merge_catalog_metadata`). Enhance `src/imports/v1_migration_router.py`, `scripts/export_v1_ratings.py`, and `scripts/migrate_v1_to_v2.py` (`--dry-run` / `--apply`) to auto-select the sole v1 Neon user, resolve/report `tmdb_id IS NULL` rows, re-pull fresh TMDB stats on upload, and verify SHA-256 parity.

## Mutation & Property Scope
`src/catalog/domain.py` (`merge_catalog_metadata`) and `src/imports/domain.py` (`select_best_tmdb_candidate`, `compute_v1_checksum`) with Hypothesis `@given` properties and `>=80%` Mutmut kill score.

## Definition of Done
1. Alembic `0003_rich_movie_metadata` round-trips cleanly (`upgrade head -> downgrade base -> upgrade head`) on PostgreSQL 16 and SQLite.
2. `MovieMetadataPort.get_movie` pulls credits and stats; `upsert_from_catalog` never overwrites non-null detail fields with `None`.
3. `scripts/migrate_v1_to_v2.py --dry-run` and `--apply` verify count and SHA-256 parity end to end.
