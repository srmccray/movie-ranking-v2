---
id: '0150'
title: "Rich post-watch domain, Alembic schema, vocabulary, and filter API"
status: Complete
prs:
  - "#252"
created: 2026-12-27
persona: Sam
target_bc: library
dependencies:
  - TASK-0149
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0007
  - ADR-0009
  - ADR-0025
  - ADR-0030
governing_prds:
  - PRD-0014
governing_stories:
  - US-0150
---

# TASK-0150: Rich post-watch domain, Alembic schema, vocabulary, and filter API

## Summary
Extend `WatchRecord`, `WatchEventModel`, and library API contracts with streaming/screening platform sub-context, 8 curated craft/vibe standout aspects, and an undated historical backfill flag:

1. **Domain (`src/library/domain.py`)**:
   - Add `VALID_STANDOUT_ASPECTS` (`direction`, `acting`, `screenplay`, `visuals`, `score`, `pacing`, `ending`, `vibe`), `normalize_watch_platform(raw)`, and `normalize_standout_aspects(raw)`.
   - Add `watch_platform: str | None`, `standout_aspects: tuple[str, ...]`, and `has_exact_date: bool = True` to `WatchRecord` and `LibraryEntryAggregate`.
2. **Schema & API (`src/library/models.py`, `alembic/versions/0010_*.py`, `src/library/{schemas,repository,queries,router,bulk_*}.py`)**:
   - Add columns cleanly via Alembic `0010`, add `watch_platforms` to `/vocabulary`, support `watch_platform`, `standout_aspect`, `has_exact_date` filters on `GET /watches`, and regenerate `web/openapi.json` & `schema.generated.ts`.

## Generative Property Invariants & Mutation Testing Scope
- `src/library/domain.py` normalizers & invariants verified with Hypothesis `@given` and `mutmut` (`>=80%`).

## Definition of Done
1. Platform, validated 8-chip standout aspects, and undated flags persist, bulk-patch, filter, and surface in vocabulary cleanly.
2. Full preflight + `mutmut` (`>=80%`) passes.
