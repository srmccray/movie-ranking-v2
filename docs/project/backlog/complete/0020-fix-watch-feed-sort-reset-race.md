---
id: '0020'
title: "Fix watch feed sort flash and reset race"
status: Complete
prs:
  - "#30"
created: 2026-12-21
persona: Sam
target_bc: web
dependencies:
  - TASK-0019
governing_adrs:
  - ADR-0017
  - ADR-0022
governing_prds:
  - PRD-0002
governing_stories:
  - US-0025
---

# TASK-0020: Fix watch feed sort flash and reset race

## Summary
Fix the sorting bug in `web/src/App.tsx` where `loadWatches` depends on `[sort]` inside the session-boot `getMe()` `useEffect` (`[loadWatches]`), causing `setSort(nextSort)` to re-trigger initial boot and immediately call `loadWatches(1, "recent")` after briefly flashing `nextSort`. Decouple session boot (`[]` deps) from feed sorting and add a monotonic request sequence / `AbortController` guard so stale out-of-order responses never overwrite newer sort selections.

## Mutation & Property Scope
Vitest (`web/src/__tests__/App.test.tsx`) and Playwright E2E regression tests (`web/e2e/app.spec.ts`) verifying sort stability across `rating`, `title`, `year`, `oldest`, and `recent`.

## Definition of Done
1. Changing the sort selector in `LibraryView` persists the selected order without flashing back to `recent`.
2. Out-of-order responses from slower earlier requests are discarded cleanly.
3. Vitest, Playwright E2E, and Axe WCAG checks pass with 0 violations.
