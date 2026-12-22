---
id: '0039'
title: "Single-flight token refresh mutex and graceful session-expiry recovery"
status: Complete
prs:
  - "#61"
created: 2026-12-21
persona: Sam
target_bc: web
dependencies:
  - TASK-0004
  - TASK-0010
governing_adrs:
  - ADR-0015
  - ADR-0016
  - ADR-0017
governing_prds:
  - PRD-0001
governing_stories:
  - US-0042
---

# TASK-0039: Single-flight token refresh mutex and graceful session-expiry recovery

## Root Cause
When an access token expires while `AnalyticsView.tsx` mounts (`Promise.all([getActivity(), getStats(), getGenres(), getRatings()])`), `web/src/api/client.ts` handles each `401` independently with no single-flight mutex—firing 4 concurrent `POST /api/v1/auth/refresh` requests that race one-time refresh-token rotation and cause requests 2–4 to fail refresh and clear session cookies. Additionally, `getMe()` disables `allowRefresh` even when a `csrf_token` cookie is present, and an unrecoverable refresh failure leaves the authenticated shell mounted displaying raw `"Token verification failed: Signature has expired"` errors.

## Proposed Changes
1. **Single-Flight Refresh Mutex (`web/src/api/client.ts`)**:
   - Introduce `refreshInFlight: Promise<boolean> | null` coalescing concurrent `401` callers onto a single `POST /api/v1/auth/refresh` request and replaying each awaiting caller once (`allowRefresh = false`) on `204`.
2. **Silent Boot Refresh on `/api/v1/auth/me` (`web/src/api/client.ts`)**:
   - Allow single-flight refresh on `/api/v1/auth/me` `401` responses whenever `readCsrfCookie()` is non-empty, skipping `/refresh` for anonymous first-time visitors without `csrf_token` and never recursively refreshing `/api/v1/auth/refresh` or `/api/v1/auth/logout`.
3. **Graceful Session-Expiry Recovery (`web/src/api/client.ts`, `web/src/App.tsx`)**:
   - When `POST /api/v1/auth/refresh` fails (`!refreshResp.ok`), clear `movieDetailCache` and emit an `onSessionExpired` notification subscribed by `App.tsx`, resetting cleanly to the Sign-In card with a user-friendly `"Your session expired. Please sign in again."` banner.

## Mutation & Property Scope
Frontend Vitest unit tests (`client.ts` 4-way concurrent `401` single-flight refresh assertion, `getMe()` silent boot refresh with `csrf_token`, anonymous `getMe()` zero-refresh fast path, and unrecoverable `401` `App.tsx` sign-in transition) plus Playwright E2E coverage.

## Definition of Done
1. Concurrent `401` requests coalesce onto exactly one `POST /api/v1/auth/refresh` call and replay cleanly upon `204`.
2. Returning users with `csrf_token` silently refresh on `/api/v1/auth/me` `401`; unrecoverable refresh failures clear caches and return cleanly to Sign-In with a friendly expiration notice.
3. All Vitest, Playwright E2E, and `@axe-core/playwright` checks pass cleanly.
