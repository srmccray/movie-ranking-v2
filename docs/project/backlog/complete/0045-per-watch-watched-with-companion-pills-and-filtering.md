---
id: '0045'
title: "Per-watch 'Watched with' companion pills in add/edit UI, watch tiles, and library filters"
status: Complete
prs:
  - "#65"
created: 2026-12-21
persona: Sam
target_bc: library
dependencies:
  - TASK-0025
  - TASK-0031
  - TASK-0036
governing_adrs:
  - ADR-0017
  - ADR-0025
  - ADR-0026
governing_prds:
  - PRD-0010
governing_stories:
  - US-0046
---

# TASK-0045: Per-watch 'Watched with' companion pills in add/edit UI, watch tiles, and library filters

## Summary
Add lightweight per-watch `"Watched with"` companion tracking akin to tags—stored per-watch on `WatchEvent` (so rewatches can record different companions) and exposed as interactive pill chips in `LogWatchModal`, inline `MovieCardDetails` edit UI, feed tiles, `<MovieDetailDrawer />`, and `LibraryFilterModal`.

## Full-Stack Vertical Slice
1. **Domain & Migration (`src/library/domain.py`, `src/library/models.py`, `alembic/versions/0006_add_watched_with_to_watch_events.py`)**:
   - Add `watched_with: list[str]` (`JSON`, non-null default `[]`) to `watch_events` and `WatchRecord`.
   - Implement `normalize_watched_with(...)` akin to `normalize_entry_tags` (max 12 companions × 32 chars, trimmed slug normalization, deduplicated preserving order), backed by Hypothesis `@given` property tests and `>=80%` `mutmut` kill score.
2. **API & OpenAPI (`src/library/schemas.py`, `src/library/repository.py`, `src/library/queries.py`, `src/library/router.py`)**:
   - Support `watched_with` on `POST /api/v1/library/watches`, `PATCH /api/v1/library/watches/{watch_id}`, `WatchTileDTO` / `WatchEventDTO` / `MovieDetailResponseDTO`, and `GET /api/v1/library/watches?watched_with=...`.
   - Regenerate `web/openapi.json` and `web/src/api/schema.generated.ts`.
3. **Add/Edit, Feed & Filter Pill UI (`WatchEnrichmentFields.tsx`, `MovieCardDetails.tsx`, `MovieCard.tsx`, `MovieDetailDrawer.tsx`, `LibraryFilterModal.tsx`)**:
   - Add a `"Watched with"` pill input + 1-tap quick-select pills (suggested from existing companions in the loaded feed) inside `WatchEnrichmentFields.tsx` (shared across `LogWatchModal` and `MovieCardDetails`).
   - Render distinct companion pills on watch feed tiles and `<MovieDetailDrawer />` watch history, and allow filtering by companion in `LibraryFilterModal` + Active Filter Pills.

## Mutation & Property Scope
Hypothesis `@given` normalization properties, `mutmut` (`>=80%`) on `src/library/domain.py`, backend Alembic & API filter tests, Vitest specs, and Playwright E2E + `@axe-core/playwright`.

## Definition of Done
1. Per-watch `watched_with` persists on `WatchEvent`, round-trips via API/OpenAPI, and filters cleanly in `GET /api/v1/library/watches`.
2. `"Watched with"` pills are editable in both `LogWatchModal` and inline `MovieCardDetails`, displayed on tiles/drawer, and pass all `pytest`, `mutmut`, Vitest, Playwright E2E, and Axe checks.
