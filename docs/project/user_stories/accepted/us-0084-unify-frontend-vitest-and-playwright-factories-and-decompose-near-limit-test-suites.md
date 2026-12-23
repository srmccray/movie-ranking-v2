---
id: '0084'
title: "Unify frontend Vitest and Playwright factories and decompose near-limit test suites"
status: Accepted
created: 2026-12-22
persona: "Dev"
target_bc: "web"
feature: "FEAT-WEB-84"
governing_prd: "PRD-0007"
scenarios:
  - "Shared Vitest helpers eliminate 14 duplicate mockJsonResponse definitions and repeated payload literals"
  - "App.test.tsx and AnalyticsDrilldown.test.tsx shrink well below 250 lines with clean afterEach state reset"
  - "Playwright E2E specs share e2e/helpers.ts for axe checks, Google sign-in, and watch logging"
---

# US-0084 — Unify frontend Vitest and Playwright factories and decompose near-limit test suites

## Governing PRD
- [`PRD-0007: Guardrails, Preflight and AI Evaluation`](../../product/accepted/prd-0007-guardrails--preflight-and-ai-evaluation.md)

## User Story

**As a** Dev,
**I want** shared Vitest fixture factories (`testHelpers.ts` + `test-setup.ts`) and shared Playwright helpers (`web/e2e/helpers.ts`),
**So that** `App.test.tsx` (381L) and `AnalyticsDrilldown.test.tsx` (364L) drop well below the 400-line ceiling and mock cleanup is consistent across every test.

## Acceptance Criteria

```gherkin
Scenario: Shared Vitest helpers eliminate 14 duplicate mockJsonResponse definitions and repeated payload literals
  Given web/src/__tests__/testHelpers.ts and all 17 Vitest suites
  When mocking JSON responses, watch tiles, movie details, analytics dashboards, wrapped reports, and fetch routers
  Then tests import typed factories rather than repeating 50-90 line inline payload literals

Scenario: App.test.tsx and AnalyticsDrilldown.test.tsx shrink well below 250 lines with clean afterEach state reset
  Given App.test.tsx, AnalyticsDrilldown.test.tsx, and browser localStorage/matchMedia/csrf_token cookie mocks
  When running vitest run
  Then both files are under 250 lines and cookies/globals reset cleanly after each test

Scenario: Playwright E2E specs share e2e/helpers.ts for axe checks, Google sign-in, and watch logging
  Given web/e2e/app.spec.ts and web/e2e/milestone10.spec.ts
  When running Playwright E2E tests
  Then both specs share expectAccessible, signInWithGoogle, and logMovieWatch from web/e2e/helpers.ts
```
