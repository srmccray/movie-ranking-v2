---
id: '0044'
title: "Sign in to Movie Ranking exclusively with Google via OIDC idp_hint and per-client auth policy"
status: Accepted
created: 2026-12-21
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-44"
governing_prd: "PRD-0001"
scenarios:
  - "Movie Ranking sign-in card presents Continue with Google and forwards idp_hint=google to OIDC authorize"
  - "identity-service enforces Google-only policy for movie-ranking-web while preserving Silent SSO"
---

# US-0044 — Sign in to Movie Ranking exclusively with Google via OIDC idp_hint and per-client auth policy

## Governing PRD
- [`PRD-0001: Identity-Service Sign-In`](../../product/accepted/prd-0001-identity-service-sign-in.md)

## User Story

**As a** Sam,
**I want** Movie Ranking sign-in to present a clean **"Continue with Google"** flow backed by standard OIDC `idp_hint=google` and per-client `allowed_auth_methods: ["google"]` enforcement in `identity-service`,
**So that** username/password and passkey prompts never clutter Movie Ranking authentication while preserving cross-app Silent SSO and a pure OIDC boundary.

## Acceptance Criteria

```gherkin
Scenario: Movie Ranking sign-in card presents Continue with Google and forwards idp_hint=google to OIDC authorize
  Given an unauthenticated user visits Movie Ranking
  When the Sign-In card renders and the user clicks "Continue with Google"
  Then GET /api/v1/auth/login redirects to identity-service /oauth/authorize with idp_hint=google alongside client_id, S256 PKCE, and signed state
```

```gherkin
Scenario: identity-service enforces Google-only policy for movie-ranking-web while preserving Silent SSO
  Given movie-ranking-web is configured in identity-service with allowed_auth_methods: ["google"]
  When /oauth/authorize receives an authorization request for movie-ranking-web with idp_hint=google
  Then an active Google-authenticated portal session completes Silent SSO without re-prompting, an unauthenticated browser is routed directly to Google OAuth (or renders the Google-only portal view on error), and password/passkey login or auth-code issuance is rejected for movie-ranking-web
```
