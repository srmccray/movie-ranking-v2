---
id: '0146'
title: "Half-star rating (0.5–5.0) domain, Alembic migration, and library API"
status: Complete
prs: ["#246"]
created: 2026-12-27
persona: Sam
target_bc: library
dependencies:
  - TASK-0145
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0007
  - ADR-0009
  - ADR-0025
  - ADR-0030
governing_prds:
  - PRD-0002
governing_stories:
  - US-0146
---

# TASK-0146: Half-star rating (0.5–5.0) domain, Alembic migration, and library API

## Summary
Upgrade the rating domain, database schema, and API contracts from integer `1..5` to `0.5–5.0` half-star increments (`10` discrete steps) while preserving existing integer ratings and v1 migration SHA-256 parity:

1. **Domain (`src/library/domain.py`)**:
   - Add `VALID_HALF_STAR_RATINGS` and `normalize_rating(raw)` rejecting booleans, non-finite floats, `<0.5`, `>5.0`, and non-`0.5` multiples.
   - Update `Rating`, `WatchRecord.rating`, and `LibraryEntryAggregate` to `float`.
2. **Persistence & Migration (`src/library/models.py`, `alembic/versions/0009_half_star_ratings.py`)**:
   - Migrate `library_entries.current_rating` and `watch_events.rating` from `Integer` to `Float` with CHECK constraints `(col >= 0.5 AND col <= 5.0 AND (col * 2) = CAST(col * 2 AS INTEGER))`.
3. **API & Cross-BC Parity (`src/library/*`, `src/catalog/*`, `src/analytics/*`, `src/imports/v1_migration_router.py`)**:
   - Validate half-star steps on `LogWatchRequestDTO`, `EditWatchRequestDTO`, `GET /watches` `rating`/`min_rating`, and `/rewatch-pick` (`422` on non-`0.5` increments).
   - Keep `v1_migration_router.py` `verify` hashing `int(round(rating))` for SHA-256 v1 checksum compatibility.
   - Regenerate `web/openapi.json` and `web/src/api/schema.generated.ts`.

## Generative Property Invariants & Mutation Testing Scope
- `src/library/domain.py` (`Rating`, `normalize_rating`, `WatchRecord`) tested with Hypothesis `@given` and `mutmut` (`>=80%` kill score).

## Definition of Done
1. Half-star `0.5..5.0` ratings persist, filter, and validate cleanly; Alembic `0009` upgrades cleanly on SQLite & Postgres; v1 checksums stay intact.
2. Full preflight + `mutmut` (`>=80%`) passes.
