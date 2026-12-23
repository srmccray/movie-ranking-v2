---
id: '0066'
title: "Add watch_format filtering to GET /api/v1/library/watches, SVG format filter chips in LibraryFilterModal, active filter pills, and flyout cross-linking"
status: Complete
completed: 2026-12-22
prs:
  - "#88"
created: 2026-12-22
persona: Sam
target_bc: library
dependencies:
  - TASK-0036
  - TASK-0058
governing_adrs:
  - ADR-0007
  - ADR-0017
  - ADR-0025
  - ADR-0026
governing_prds:
  - PRD-0010
governing_stories:
  - US-0066
---

# TASK-0066: Add watch_format filtering to GET /api/v1/library/watches, SVG format filter chips in LibraryFilterModal, active filter pills, and flyout cross-linking

## Summary
Complete end-to-end filtering and Analytics cross-linking for `watch_format` (`theater | home | airplane`) (`<400` lines/file; `0` DB migrations; `0` new npm/Python packages):

1. **Backend `watch_format` Query Filter (`src/library/router.py`, `src/library/queries.py`, `web/openapi.json`, `web/src/api/schema.generated.ts`, `web/src/api/client.ts`, `docs/reference/api-endpoints.md`)**:
   - Add optional `watch_format: WatchFormat | None = Query(default=None)` (`theater | home | airplane`) to `GET /api/v1/library/watches`, filtering `WatchEventModel.watch_format == watch_format` strictly within `owner_id`.
   - Export updated OpenAPI schema & TypeScript types, add `watch_format?: "theater" | "home" | "airplane"` to `WatchFilters` in `web/src/api/client.ts` and `useWatchFeed.ts`, and document the parameter in `docs/reference/api-endpoints.md`.
2. **Filter Modal SVG Chips, Active Filter Pill & Flyout Cross-Link (`LibraryFilterModal.tsx`, `LibraryFilterBar.tsx`, `App.tsx`)**:
   - Add a `Viewing Format` chip group (`All Formats` + `<WatchFormatIcon />` paired with `Theater`, `Home`, `Airplane` from `TASK-0058`) inside `LibraryFilterModal.tsx`.
   - Include `Boolean(filters.watch_format)` in `advancedCount` and render a removable active format filter pill in `LibraryFilterBar.tsx`.
   - Extend `onOpenInMovies` in `App.tsx` to handle `kind === "format"` (setting `watch_format`), `kind === "rating"`, and `kind === "companion"` so Analytics drill-down flyouts cross-link seamlessly into the filtered Movies view.
3. **Verification Scope**:
   - Add FastAPI `/api/v1/library/watches?watch_format=...` integration tests, Vitest filter modal & active pill tests, and Playwright E2E + `@axe-core/playwright` checks.

## Generative Property Invariants & Mutation Testing Scope
FastAPI owner-scoped `watch_format` query filter integration tests, Vitest filter modal/active pill specs, and Playwright E2E + `@axe-core/playwright` checks.

## Definition of Done
1. `GET /api/v1/library/watches?watch_format=...` filters watches accurately, `LibraryFilterModal` & `LibraryFilterBar` expose `Viewing Format` SVG chips & active pills, and Analytics `Venue Formats` flyouts cross-link to filtered `Movies`.
2. All files stay `<400` lines, `docs/reference/api-endpoints.md` is updated, and `pytest`, Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass cleanly.
