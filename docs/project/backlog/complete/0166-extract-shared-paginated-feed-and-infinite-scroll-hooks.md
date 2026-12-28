---
id: '0166'
title: "Extract shared usePaginatedFeed and useInfiniteScrollSentinel hooks"
status: Complete
created: 2026-12-28
completed: 2026-12-28
persona: Quinn
target_bc: web
dependencies:
  - TASK-0165
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0026
governing_prds:
  - PRD-0017
governing_stories:
  - US-0166
prs:
  - '#283'
---

# TASK-0166: Extract shared usePaginatedFeed and useInfiniteScrollSentinel hooks

## Summary
Eliminate duplicated pagination, abort/race-guard, stale-refresh, and `IntersectionObserver` logic across `Movies` and `Watchlist` (`<400` lines/file):

1. **`web/src/hooks/usePaginatedFeed.ts`**:
   - Encapsulate `sort`, `filters`, `feedPage`, `feedError`, `loading`, `loadingMore`, `AbortController`, `reqSeqRef`, `staleRef` + `ensureLoaded`/`markStale`, deduplicated `loadMore`, and `refreshCurrent` window preservation.
   - Refactor `useWatchFeed.ts` and `useWatchlistFeed.ts` onto `usePaginatedFeed`.
2. **`web/src/hooks/useInfiniteScrollSentinel.ts`**:
   - Encapsulate `IntersectionObserver` (`rootMargin: "300px"`) and adopt it in `LibraryView.tsx` and `WatchlistView.tsx`.

## Verification Scope
- Add `web/src/__tests__/PaginatedFeedHook.test.tsx` testing race cancellation, deduplication, and `refreshCurrent`.
- Full canonical preflight and Playwright E2E pass.

## Generative Property Invariants & Mutation Testing Scope
- Pure frontend hook slice verified via Vitest and Playwright E2E; zero Python domain modules modified.

## Definition of Done
1. `useWatchFeed.ts` and `useWatchlistFeed.ts` delegate shared feed state to `usePaginatedFeed.ts`.
2. `LibraryView.tsx` and `WatchlistView.tsx` share `useInfiniteScrollSentinel.ts`.
