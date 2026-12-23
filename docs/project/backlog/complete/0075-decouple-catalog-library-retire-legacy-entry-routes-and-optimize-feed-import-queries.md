---
id: '0075'
title: "Decouple catalog->library reverse import, retire legacy entry routes, unify Library write repository, and optimize feed/import queries"
status: Complete
prs: ["#125"]
created: 2026-12-22
persona: Robin
target_bc: library
dependencies:
  - TASK-0074
governing_adrs:
  - ADR-0007
  - ADR-0014
  - ADR-0025
governing_prds:
  - PRD-0002
governing_stories:
  - US-0075
---

# TASK-0075: Decouple catalog->library reverse import, retire legacy entry routes, unify Library write repository, and optimize feed/import queries

## Summary
1. **DDD Boundary & Legacy Route Retirement**: Remove `from library.models import LibraryEntryModel` in `src/catalog/router.py` via a composition-wired lookup port and enforce full BC DAG direction in `scripts/ci_invariants.py`; retire superseded legacy routes (`GET /api/v1/library`, `GET /api/v1/library/{entry_id}`, `DELETE /api/v1/library/{entry_id}` and `list_library_entries`), migrating `watch_library.feature` / `test_bdd_library.py` and removing dead client calls + regenerating `web/openapi.json` & `schema.generated.ts`.
2. **Unified Repository & `<400`-Line Modularity**: Route `bulk_router.py` writes and `purge_owner_library` through `library/repository.py` + `LibraryEntryAggregate.edit_watch`, drop post-commit N+1 refreshes, split read helpers into `library/queries.py` (`repository.py` 342L -> ~200L), deduplicate `serialize_entry`/`serialize_movie_detail` in `library/schemas.py` and `resolve_genre_names` in `catalog/domain.py`, extract fixtures from `src/catalog/fake_adapter.py` (335L -> ~55L) into `catalog/fixtures.py`, and remove dead `V1MovieRecord` & `"prime_import"`.
3. **Query Optimization**: Replace Python full-owner scans in `src/library/queries.py` with single-pass SQL + `ROW_NUMBER() OVER (...)` and `NOT EXISTS` for rewatch picks; batch-prefetch movies and entries in `v1_migration_router.py`.

## Generative Property Invariants & Mutation Testing Scope
- Hypothesis `@given(...)` invariants on `LibraryEntryAggregate.edit_watch` (full enrichment normalization, date/rating recomputation, `watch_count` conservation) and `catalog.domain.resolve_genre_names` (`>= 80%` `mutmut` kill score on `library.domain` and `catalog.domain`).
- AST bounded-context DAG enforcement (`catalog` has zero `library` imports) plus SQL window `watch_number` and batched v1 migration verification.

## Definition of Done
1. `catalog` has zero `library` imports, legacy entry routes are retired, all BDD/property/unit/frontend checks pass, and every modified file stays `<300` lines.
