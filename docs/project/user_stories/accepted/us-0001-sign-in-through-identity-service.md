---
id: '0001'
title: "Sign in through identity-service"
status: Accepted
created: 2026-12-20
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-01"
governing_prd: "PRD-0001"
scenarios:
  - "Unauthenticated visitor is redirected to identity-service"
  - "Successful sign-in lands on my library"
  - "Expired session prompts re-authentication"
---

# US-0001 — Sign in through identity-service

## Governing PRD
- [`PRD-0001: Identity-Service Sign-In`](../../product/accepted/prd-0001-identity-service-sign-in.md)

## User Story

**As a** Sam,
**I want** to "Sign in through identity-service",
**So that** the web context delivers the PRD outcome through its public frontdoor.

## Acceptance Criteria

```gherkin
Scenario: Unauthenticated visitor is redirected to identity-service
  Given I have no session
  When I open the app's library page
  Then I am redirected via `/api/v1/auth/login` to the identity-service authorize URL with an `S256` PKCE challenge for client `movie-ranking-web` and a signed state cookie
```

```gherkin
Scenario: Successful sign-in lands on my library
  Given I am signed in at the local identity sandbox
  When the Cookie BFF `/api/v1/auth/callback` completes
  Then the backend sets `HttpOnly` session cookies and `csrf_token` (with zero tokens in the URL or `localStorage`) and I see my own library
```

```gherkin
Scenario: Expired session prompts re-authentication
  Given my access cookie expired after a week idle while my refresh cookie is valid (or both are revoked)
  When I return to the app and perform an action
  Then valid refresh cookies silently rotate via `/api/v1/auth/refresh`, and missing/revoked refresh cookies prompt sign-in without losing unsaved input; unsafe cookie writes without `X-CSRF-Token` return `403`
```
