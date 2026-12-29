---
id: '0168'
title: "Centralize catalog movie hydration, read-only ranking GETs, and v1-migration gate"
status: Complete
created: 2026-12-28
completed: 2026-12-28
persona: Robin
target_bc: catalog
dependencies:
  - TASK-0167
governing_adrs:
  - ADR-0003
  - ADR-0007
  - ADR-0014
  - ADR-0023
  - ADR-0030
governing_prds:
  - PRD-0017
governing_stories:
  - US-0168
prs:
  - '#287'
---

# TASK-0168: Centralize catalog movie hydration, read-only ranking GETs, and v1-migration gate

## Summary
Eliminate cross-router duplication, unnecessary DB writes on `GET`, and unconditional production exposure of one-time import routes:

1. **Centralized Catalog Hydration (`src/catalog/models.py`, `src/library/router.py`, `watchlist_router.py`)**:
   - Add `has_rich_metadata` and `ensure_rich_catalog_movie(session, port, tmdb_id)` in `catalog/models.py` and call it from `library/router.py` and `library/watchlist_router.py`.
2. **Read-Only Steady-State Ranking GETs (`src/library/ranking_repository.py`, `ranking_router.py`)**:
   - Track whether `sync_and_load_owner_ranks` mutated rows and skip `session.flush()` / `session.commit()` on `GET /rankings*` when `mutated` is `False`.
3. **Production `v1-migration` Gate (`src/core/config.py`, `src/composition/app.py`)**:
   - Default `enable_v1_migration` to `False` in `staging`/`production` and `True` in `local`/`test`.

## Verification Scope
- Frontdoor tests verifying production `enable_v1_migration` 404 gate and zero-commit steady-state ranking `GET` behavior.
- Full canonical preflight, OpenAPI check, and Playwright E2E pass.

## Generative Property Invariants & Mutation Testing Scope
- Maintain existing Hypothesis/Mutmut gates; pure router/repository/config hardening.

## Definition of Done
1. Duplicated `_has_rich_metadata` helpers are removed; `GET /rankings*` only commits when seeding/pruning occurs.
2. `POST /api/v1/imports/v1-migration` returns 404 in `production` unless `ENABLE_V1_MIGRATION=true`.
