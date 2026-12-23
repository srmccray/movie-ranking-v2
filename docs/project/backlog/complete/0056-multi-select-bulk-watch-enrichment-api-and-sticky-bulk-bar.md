---
id: '0056'
title: "Add transactional PATCH /api/v1/library/watches/bulk endpoint, Compact List row checkboxes, and sticky Bulk Action Bar"
status: Complete
completed: 2026-12-22
prs:
  - "#97"
created: 2026-12-22
persona: Sam
target_bc: library
dependencies:
  - TASK-0048
  - TASK-0055
  - TASK-0058
governing_adrs:
  - ADR-0007
  - ADR-0017
  - ADR-0025
  - ADR-0026
governing_prds:
  - PRD-0010
  - PRD-0011
governing_stories:
  - US-0056
---

# TASK-0056: Add transactional PATCH /api/v1/library/watches/bulk endpoint, Compact List row checkboxes, and sticky Bulk Action Bar

## Summary
Enable multi-select batch backfilling and editing in **Compact List** via a transactional backend bulk endpoint and sticky Bulk Action Bar (`<400` lines/file, `0` new npm dependencies):

1. **Pure Domain Merge & Transactional Bulk Endpoint (`src/library/domain.py`, `src/library/bulk_router.py`, `src/library/bulk_schemas.py`, `web/openapi.json`, `web/src/api/client.ts`, `docs/reference/api-endpoints.md`)**:
   - Add pure helpers in `src/library/domain.py` (`merge_entry_tags`, `merge_watched_with`) combining existing normalized values with additive `add_tags` / `add_watched_with` while enforcing `MAX_ENTRY_TAGS` / `MAX_WATCHED_WITH` limits (`>=80%` `mutmut` kill score).
   - Add `PATCH /api/v1/library/watches/bulk` accepting `watch_ids: list[str]` (`1..100`, strictly owner-scoped) plus optional `watch_format` (`theater | home | airplane | null` when `"watch_format" in model_fields_set`), `add_tags`, `add_watched_with`, `is_favorite`, and `would_not_rewatch`.
   - Deduplicate shared `LibraryEntryModel` updates when multiple selected watches belong to the same movie (rewatches), commit atomically, and return updated `LibraryEntryDTO` records.
   - Regenerate `web/openapi.json` & `web/src/api/schema.generated.ts`, add `api.bulkEditWatches(...)` in `web/src/api/client.ts` (invalidating `movieDetailCache`, `vocabularyCache`, and `drilldownCache`), and add `bulkPatchWatches(...)` in `web/src/hooks/useWatchFeed.ts`.
2. **Compact List Checkboxes & Sticky Bulk Action Bar (`CompactWatchList.tsx`, `BulkWatchActionBar.tsx`, `web/src/styles/compact_list.css`)**:
   - Add leading selection checkboxes on `CompactWatchRow` + header `Select all loaded` checkbox + `Shift+Click` range selection.
   - Render a high-contrast sticky `<BulkWatchActionBar />` when `selectedIds.size > 0`:
     - Shows `"{N} selected"` count
     - Batch **Set Format** (`Home` / `Theater` / `Airplane` using `<WatchFormatIcon />` + label from `TASK-0058`), **+ Tag** (quick-tap existing tag or type new), **+ Watched With** (quick-tap existing companion or type new), **Mark ♥ Favorite**, and **Clear selection**
     - Reconciles all updated watch tiles in place without losing infinite-scroll position.

## Generative Property Invariants & Mutation Testing Scope
- **Domain Invariants (`tests/test_library_properties.py`)**: `merge_entry_tags` and `merge_watched_with` satisfy idempotency, deduplication, and `MAX_ENTRY_TAGS` / `MAX_WATCHED_WITH` bounds (`>=80%` `mutmut` kill score on `src/library/domain.py`).
- **Verification**: FastAPI bulk endpoint & owner-isolation tests, Vitest batch selection/apply specs, and Playwright E2E + `@axe-core/playwright` checks.

## Definition of Done
1. `PATCH /api/v1/library/watches/bulk` atomically updates owner watches (including shared-entry rewatches) and enforces owner isolation.
2. Compact List multi-select checkboxes + sticky Bulk Action Bar batch-update format, tags, companions, and favorites cleanly in place across desktop and mobile.
3. All files stay `<400` lines and pass `pytest`, `mutmut` (`>=80%`), Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants cleanly.
