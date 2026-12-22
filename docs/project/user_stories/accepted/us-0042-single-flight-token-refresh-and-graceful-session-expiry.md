---
id: '0042'
title: "Deduplicate concurrent token refreshes and recover gracefully when a session expires"
status: Accepted
created: 2026-12-21
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-42"
governing_prd: "PRD-0001"
scenarios:
  - "Concurrent 401 responses share a single in-flight refresh request and replay cleanly"
  - "Initial session check silently refreshes an expired access token when a CSRF session cookie exists"
  - "Unrecoverable refresh failure transitions cleanly to the sign-in prompt instead of showing raw JWT errors"
---

# US-0042 — Deduplicate concurrent token refreshes and recover gracefully when a session expires

## Governing PRD
- [`PRD-0001: Identity-Service Sign-In`](../../product/accepted/prd-0001-identity-service-sign-in.md)

## User Story

**As a** Sam,
**I want** concurrent API calls hitting an expired access token to share a single refresh request and unrecoverable session expirations to return me cleanly to the sign-in screen,
**So that** switching to Analytics or returning after a week never races one-time refresh tokens or leaves me stuck staring at a raw `"Token verification failed: Signature has expired"` banner.

## Acceptance Criteria

```gherkin
Scenario: Concurrent 401 responses share a single in-flight refresh request and replay cleanly
  Given an authenticated session whose short-lived access token has just expired
  When the Analytics view issues four concurrent API requests that each receive 401 Unauthorized
  Then web/src/api/client.ts issues exactly one POST /api/v1/auth/refresh request and replays all four requests once the refresh succeeds
```

```gherkin
Scenario: Initial session check silently refreshes an expired access token when a CSRF session cookie exists
  Given a returning user has a csrf_token cookie and an expired mr_access_token cookie alongside a valid mr_refresh_token cookie
  When the app boots and calls GET /api/v1/auth/me
  Then client.ts performs one single-flight POST /api/v1/auth/refresh and loads the authenticated user without forcing a manual sign-in
```

```gherkin
Scenario: Unrecoverable refresh failure transitions cleanly to the sign-in prompt instead of showing raw JWT errors
  Given both the access token and refresh token are expired or rejected by identity-service
  When any authenticated API call fails refresh
  Then client.ts clears cached movie details and notifies App.tsx to reset to the Sign-In screen with a friendly "Your session expired. Please sign in again." notice
```
