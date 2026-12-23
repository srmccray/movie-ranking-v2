---
id: '0074'
title: "Register Alembic ORM metadata, enforce SQLite FK parity, add composite DB indexes & CHECK constraints, and harden concurrent upserts"
status: Complete
prs: ["#122"]
created: 2026-12-22
persona: Dev
target_bc: core
dependencies:
  - TASK-0073
governing_adrs:
  - ADR-0013
  - ADR-0018
  - ADR-0025
governing_prds:
  - PRD-0007
governing_stories:
  - US-0074
---

# TASK-0074: Register Alembic ORM metadata, enforce SQLite FK parity, add composite DB indexes & CHECK constraints, and harden concurrent upserts

## Summary
1. **Alembic Metadata & Config Hygiene**: Import `composition.webhooks`, `catalog.models`, and `library.models` in `alembic/env.py` so `Base.metadata` contains all tables; set `path_separator = os` in `alembic.ini` eliminating pytest deprecation warnings.
2. **SQLite Foreign-Key Parity & Migration `0007`**: Enable `PRAGMA foreign_keys=ON` on SQLite connections in `src/core/database.py`; ship Alembic migration `0007` adding composite `(owner_id, watched_at, id)` and `(owner_id, external_key)` indexes on `watch_events` plus DB `CheckConstraint`s (`rating BETWEEN 1 AND 5`, `watch_count >= 1`, `watch_format IN ('theater', 'home', 'airplane')`).
3. **Concurrent Idempotent Upserts**: Harden check-then-insert paths in `src/composition/webhooks.py` and `src/catalog/models.py` against `IntegrityError` races.

## Generative Property Invariants & Mutation Testing Scope
- Schema metadata completeness (`Base.metadata.tables` includes all foundation, catalog, and library tables), SQLite `PRAGMA foreign_keys=1` enforcement, migration `0007` `upgrade -> downgrade -> upgrade` round-trips on SQLite and Postgres 16, DB `CheckConstraint` rejection of invalid ratings/counts/formats, and savepoint `IntegrityError` idempotency on duplicate webhook/catalog upserts.

## Definition of Done
1. `alembic/env.py` reflects full schema metadata, migration `0007` upgrades/downgrades cleanly on SQLite & Postgres, SQLite enforces foreign keys, and `pytest` passes with zero Alembic `path_separator` warnings.
