---
id: '0074'
title: "Register Alembic ORM metadata, enforce SQLite foreign keys, and add composite DB indexes and CHECK constraints"
status: Accepted
created: 2026-12-22
persona: "Dev"
target_bc: "core"
feature: "FEAT-CORE-74"
governing_prd: "PRD-0007"
scenarios:
  - "Alembic env.py registers all ORM tables and runs cleanly without path_separator warnings"
  - "SQLite test engines enforce PRAGMA foreign_keys=ON and migration 0007 adds composite indexes and CHECK constraints"
  - "Concurrent webhook and catalog upserts handle IntegrityError races idempotently"
---

# US-0074 — Register Alembic ORM metadata, enforce SQLite foreign keys, and add composite DB indexes and CHECK constraints

## Governing PRD
- [`PRD-0007: Guardrails, Preflight and AI Evaluation`](../../product/accepted/prd-0007-guardrails--preflight-and-ai-evaluation.md)

## User Story

**As a** Dev,
**I want** `alembic/env.py` to import all ORM models, SQLite engines to enforce foreign keys, migration `0007` to add composite indexes and DB CHECK constraints, and concurrent upserts to be idempotent,
**So that** local SQLite behavior matches production Neon Postgres and schema checks remain accurate.

## Acceptance Criteria

```gherkin
Scenario: Alembic env.py registers all ORM tables and runs cleanly without path_separator warnings
  Given Alembic loads env.py and alembic.ini
  When inspecting Base.metadata.tables or running pytest migrations
  Then all foundation, catalog, and library tables are registered and zero path_separator deprecation warnings are emitted

Scenario: SQLite test engines enforce PRAGMA foreign_keys=ON and migration 0007 adds composite indexes and CHECK constraints
  Given a database migrated to head revision 0007
  When inspecting SQLite PRAGMA foreign_keys, watch_events indexes, and column CHECK constraints
  Then foreign_keys is enabled, composite (owner_id, watched_at, id) and (owner_id, external_key) indexes exist, and rating/watch_count/watch_format CHECK constraints enforce domain bounds

Scenario: Concurrent webhook and catalog upserts handle IntegrityError races idempotently
  Given duplicate concurrent requests arrive for the same webhook event ID or TMDB movie ID
  When both execute upsert paths
  Then neither fails with an unhandled 500 IntegrityError
```
