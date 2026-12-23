---
id: '0077'
title: "Derive frontend client types from schema.generated.ts, centralize shared constants/utilities, and prune dead client exports"
status: Complete
prs: ["#128"]
created: 2026-12-22
persona: Dev
target_bc: web
dependencies:
  - TASK-0073
  - TASK-0075
  - TASK-0076
governing_adrs:
  - ADR-0002
  - ADR-0017
governing_prds:
  - PRD-0011
governing_stories:
  - US-0077
---

# TASK-0077: Derive frontend client types from schema.generated.ts, centralize shared constants/utilities, and prune dead client exports

## Summary
1. **Generated Schema Single Source of Truth (`web/src/api/client.ts`)**: Derive `MeResponse`, `DrilldownKind`, `WatchSort`, `WatchFilters`, `AnalyticsScope`, `LogWatchPayload`, and `EditWatchPayload` directly from `schema.generated.ts`, eliminating hand-rolled unions, `Parameters<typeof api.editWatch>[1]` workarounds, and `hooks/useWatchFeed.ts -> components/LibraryView.tsx` reverse imports.
2. **Centralize Shared Constants & Utilities**: Unify `NavTabKey`, `WatchFormatKey`/`WATCH_FORMATS` (removing `as` casts), `formatRuntime`, `prefersReducedMotion`, `isAbortError`, and `WATCH_FEED_PAGE_SIZE = 12`.
3. **Prune Dead Client Exports**: Remove unused `WatchEventItem`, `clearMovieDetailCache`, and any remaining dead types.

## Definition of Done
1. Zero hand-rolled duplicate OpenAPI request/enum types in `client.ts`; `tsc --noEmit`, `eslint`, and `vitest` pass cleanly.
