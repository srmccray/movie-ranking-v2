---
id: '0165'
title: "Split frontend API client and centralize reactive cross-tab mutation sync"
status: Complete
created: 2026-12-28
completed: 2026-12-28
persona: Quinn
target_bc: web
dependencies:
  - TASK-0164
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0017
governing_prds:
  - PRD-0017
governing_stories:
  - US-0165
prs:
  - '#281'
---

# TASK-0165: Split frontend API client and centralize reactive cross-tab mutation sync

## Summary
Modularize `web/src/api/client.ts` and eliminate stale cross-tab feed state when mutating watches or watchlist items from `Analytics` or `Watchlist` (`<400` lines/file):

1. **Modular API Client (`web/src/api/libraryClient.ts`, `analyticsClient.ts`, `client.ts`)**:
   - Extract watches/vocabulary/export methods into `libraryClient.ts` and analytics/wrapped methods into `analyticsClient.ts`, keeping `client.ts` as transport/CSRF/cache/event-bus core.
2. **Reactive `onLibraryMutated` Sync (`client.ts`, `useWatchFeed.ts`, `useWatchlistFeed.ts`, `App.tsx`)**:
   - Emit `onLibraryMutated(scope)` on all mutating endpoints and mark inactive tabs stale so switching back to `Movies` or `Watchlist` refreshes automatically.

## Verification Scope
- Add `web/src/__tests__/CrossTabMutationSync.test.tsx` verifying Analytics -> `MovieDetailDrawer` watch edit refreshes `Movies` on tab switch.
- Full canonical preflight and Playwright E2E pass.

## Generative Property Invariants & Mutation Testing Scope
- Frontend API/hook slice verified via Vitest and Playwright E2E; zero Python domain modules modified.

## Definition of Done
1. `client.ts`, `libraryClient.ts`, and `analyticsClient.ts` are each `<250` lines with zero breaking export changes.
2. Cross-tab mutations from `Analytics` or `Watchlist` refresh inactive feeds on tab activation.
