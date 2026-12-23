---
id: '0084'
title: "Unify frontend Vitest & Playwright factories/helpers and decompose App.test.tsx (381L) & AnalyticsDrilldown.test.tsx (364L)"
status: Complete
prs: ["#134"]
created: 2026-12-22
persona: Dev
target_bc: web
dependencies:
  - TASK-0082
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0006
  - ADR-0017
governing_prds:
  - PRD-0007
governing_stories:
  - US-0084
---

# TASK-0084: Unify frontend Vitest & Playwright factories/helpers and decompose App.test.tsx (381L) & AnalyticsDrilldown.test.tsx (364L)

## Summary
1. **Shared Vitest Factories & Setup Hygiene**: Create `web/src/__tests__/testHelpers.ts` (providing `mockJsonResponse` eliminating 14 copies, `makeWatchTile`, `makeMovieDetail`, `makeDashboardPayload`, `makeWrappedPayload`, `createMockApiFetch`, and `localStorage`/`matchMedia`/`csrf_token` setup/cleanup) and wire consistent `afterEach` resets in `test-setup.ts`.
2. **Decompose Near-Limit Suites**: Refactor `web/src/__tests__/App.test.tsx` (381L -> ~225L), `web/src/__tests__/AnalyticsDrilldown.test.tsx` (364L -> ~160L), and sibling Vitest suites onto shared factories.
3. **Shared Playwright E2E Helpers**: Extract `web/e2e/helpers.ts` (`expectAccessible`, `signInWithGoogle`, `logMovieWatch`) shared across `web/e2e/app.spec.ts` and `web/e2e/milestone10.spec.ts`.

## Definition of Done
1. Every Vitest and E2E file stays `<300` lines, and `vitest run` + `npm run test:e2e` pass 100%.
