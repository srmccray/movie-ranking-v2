---
id: '0048'
title: "Fix watched_with/tags immediate save reconciliation and add Pattern A tokenized pill combobox, quick-tap chips, and filter pills"
status: Complete
prs:
  - "#74"
created: 2026-12-21
persona: Sam
target_bc: library
dependencies:
  - TASK-0036
  - TASK-0045
governing_adrs:
  - ADR-0017
  - ADR-0025
  - ADR-0026
governing_prds:
  - PRD-0010
governing_stories:
  - US-0049
---

# TASK-0048: Fix watched_with/tags immediate save reconciliation and add Pattern A tokenized pill combobox, quick-tap chips, and filter pills

## Summary
Fix immediate UI state synchronization when saving `watched_with` and `tags` inline, and replace blind comma-separated retyping with **Pattern A** (tokenized pill combobox + top quick-tap chips + 1-tap filter pills backed by an owner vocabulary endpoint):

1. **Immediate Save & Server Reconciliation (`web/src/hooks/useWatchFeed.ts`)**:
   - Add `watched_with` to the optimistic projection in `patchWatchOptimistically` (which previously omitted `watched_with`, causing saved companions to disappear until a full reload).
   - Reconcile the feed tile (and sibling rewatch tiles sharing `entry_id` for `tags` / `is_favorite`) with the authoritative `LibraryEntry` returned by `PATCH /api/v1/library/watches/{watch_id}`, eliminating `tags` slug-normalization drift (e.g., `"Date Night"` -> `"date-night"`).
2. **Owner Vocabulary Endpoint & Client Cache (`src/library/queries.py`, `src/library/schemas.py`, `src/library/router.py`, `web/openapi.json`, `web/src/api/client.ts`)**:
   - Add `GET /api/v1/library/vocabulary` returning `{ tags: [{ value, count }], watched_with: [{ value, count }] }` ordered by frequency descending then value ascending across the owner's full library (not just the first infinite-scroll page).
   - Cache vocabulary in `web/src/api/client.ts` and invalidate/refresh on `logWatch`, `editWatch`, and `deleteWatch`.
3. **Pattern A Tokenized Pill Combobox + Quick-Tap Chips (`web/src/components/TokenPillInput.tsx`, `web/src/components/WatchEnrichmentFields.tsx`)**:
   - Extract a `<TokenPillInput />` component (`<400` lines, `0` new npm deps) shared across `Watched with` and `Tags` inside `WatchEnrichmentFields.tsx`:
     - Removable selected pills
     - Top ~6–8 unselected quick-tap chips (`+ Alice`, `+ #comfort-movie`) for zero-typing selection
     - Inline type-ahead autocomplete filtering remaining existing values with `Enter`, `,`, `Backspace`, `Escape`, or tap to select or create a new item.
4. **1-Tap Vocabulary Filter Pills (`web/src/components/LibraryFilterModal.tsx`)**:
   - Surface clickable existing `tags` and `watched_with` pills inside `LibraryFilterModal` alongside text input filtering so filtering is 1-tap.

## Generative Property Invariants & Mutation Testing Scope
- **Domain Property Invariants**: `aggregate_vocabulary` deduplicates tags and companions deterministically, preserves first-seen companion casing, and sorts by descending frequency then lexicographical value (`tests/test_library_properties.py`).
- **Mutation Testing**: `src/library/domain.py` maintains `>=80%` mutant kill score under `mutmut`.
- **INVEST & Modularity**: Extracts reusable `<TokenPillInput />` (`<240` lines) and keeps all backend/frontend files `<400` lines with zero new npm dependencies.

## Definition of Done
1. Editing `watched_with` or `tags` inline on a watch card renders normalized pills on the tile immediately upon save without a page reload.
2. `GET /api/v1/library/vocabulary` returns owner-scoped tag and companion frequencies, and Pattern A tokenized pill comboboxes + quick-tap chips work in `LogWatchModal`, `MovieCardDetails`, and `LibraryFilterModal`.
3. All files stay `<400` lines and pass `pytest`, Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps health/invariants cleanly.
