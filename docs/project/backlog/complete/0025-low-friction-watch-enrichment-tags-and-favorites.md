---
id: '0025'
title: "Low-friction watch enrichment, tags & favorites"
status: Complete
prs:
  - "#35"
created: 2026-12-21
persona: Sam
target_bc: library
dependencies:
  - TASK-0024
governing_adrs:
  - ADR-0013
  - ADR-0025
  - ADR-0026
governing_prds:
  - PRD-0010
governing_stories:
  - US-0030
---

# TASK-0025: Low-friction watch enrichment, tags & favorites

## Summary
Add Alembic migration `0004` introducing optional `notes` (`String(1000)`), `would_not_rewatch` (`Boolean`, default `false`), and `watch_format` (`theater | imax | streaming | home | airplane`, nullable `String(24)`) on `watch_events`, plus `is_favorite` (`Boolean`, default `false`) and `tags` (`JSON` list of normalized slugs) on `library_entries`. Keep default quick-add 2-tap simple, reveal enrichment fields via a `"+ Add details"` progressive-disclosure pill and inline/drawer edit controls, and wire `favorites_only`, `tag`, and `exclude_would_not_rewatch` into library filters and `GET /api/v1/library/rewatch-pick`.

## Mutation & Property Scope
Pure domain validators for `tags`, `watch_format`, and `notes` (`src/library/domain.py`) with Hypothesis `@given(...)` property tests and `>=80%` Mutmut kill score, plus `pytest-bdd` and Playwright E2E tests.

## Definition of Done
1. Standard 2-tap `POST /api/v1/library/watches` works identically with no optional fields supplied.
2. `PATCH /api/v1/library/watches/{id}` and `MovieDetailDrawer` persist `notes`, `would_not_rewatch`, `watch_format`, `is_favorite`, and `tags` cleanly.
3. Rewatch Picker excludes entries marked `would_not_rewatch`, and library filters support `favorites_only` and `tag`.
