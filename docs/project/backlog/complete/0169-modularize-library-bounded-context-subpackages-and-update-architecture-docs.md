---
id: '0169'
title: "Modularize src/library into watches, watchlist, rankings, and vault sub-packages"
status: Complete
created: 2026-12-28
completed: 2026-12-28
persona: Robin
target_bc: library
dependencies:
  - TASK-0168
governing_adrs:
  - ADR-0002
  - ADR-0007
  - ADR-0009
  - ADR-0014
governing_prds:
  - PRD-0017
governing_stories:
  - US-0169
prs:
  - '#289'
---

# TASK-0169: Modularize src/library into watches, watchlist, rankings, and vault sub-packages

## Summary
Organize the 27-file `src/library/` package into 4 cohesive sub-packages and update ADR/architecture docs:

1. **Sub-Package Layout (`src/library/{watches,watchlist,rankings,vault}/`)**:
   - Move watch log, watchlist, rankings, and vault/vocabulary modules into explicit sub-packages while keeping `src/library/router.py` as the `<40`-line bounded-context entry point.
   - Update imports across `src/`, `alembic/env.py`, `tests/`, and `[tool.mutmut] only_mutate` in `pyproject.toml`.
2. **Architecture Documentation (`adr-0014`, Diataxis docs)**:
   - Codify `analytics/loader.py` as the sole CQRS read-projection adapter joining `catalog` and `library` ORM models and document the sub-package structure and upstream integrations.

## Verification Scope
- `uv run platform-ci invariants --all` (0 `ddd-purity` / `bc-dag` errors), `mypy`, `pytest`, `mutmut` (`>=80%` on all 4 library domain modules), Playwright E2E, and `build-docs`.

## Generative Property Invariants & Mutation Testing Scope
- Maintain `>=80%` `mutmut` kill score on `library.watches.domain`, `library.watches.enrichment_domain`, `library.watchlist.domain`, and `library.rankings.domain`.

## Definition of Done
1. `src/library/` is cleanly split into `watches/`, `watchlist/`, `rankings/`, and `vault/` with all invariants and tests green.
2. `adr-0014` and architecture docs reflect the updated boundaries and upstream integrations.
