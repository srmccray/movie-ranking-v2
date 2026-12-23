---
id: '0001'
title: Identity-Service Sign-In
status: Accepted
created: 2026-12-20
target_persona: Sam
component: web
---

# PRD-0001 — Identity-Service Sign-In

## Who this is for

- **Sam**: Sign in via identity-service OIDC Auth Code + PKCE; no local passwords or user table; sub is the owner key.

## What the person cannot do today

- Cannot sign in to v2; v1 passwords/Google auth are not reused.
- No shared account across Stephen's apps.

## What good looks like

1. Sign-in redirects to `identity-service` (OIDC Auth Code + `S256` PKCE, client `movie-ranking-web`) via a **Stateless Cookie BFF** (`ADR-0016`: `/api/v1/auth/login`, `/callback`, `/refresh`, `/logout`, `/me`).
2. API verifies `EdDSA` JWTs offline via `identity-client` (`create_principal_dependency` with `mr_access_token` cookie + `X-CSRF-Token` double-submit, plus `Authorization: Bearer` for CLI/tests); `sub` is the owner key with zero local user/password tables.
3. Weekly return visits silently rotate tokens via the `HttpOnly` refresh cookie without losing form state.
4. `user.deleted` webhook purges that user's data.

## What this does not do

- Local password/Google auth or MFA UI (owned by `identity-service`).
- Multi-user sharing or workspaces.
- Storing OAuth tokens in `localStorage` or browser JavaScript.

## Checkable Outcomes

1. An unauthenticated request to any data endpoint returns `401` (RFC 7807).
2. Completing the Cookie BFF `/api/v1/auth/callback` sets `HttpOnly` session cookies and `csrf_token` without exposing tokens in the URL or `localStorage`.
3. Unsafe cookie-authenticated requests without a matching `X-CSRF-Token` header return `403`.
4. A token for a different `sub` cannot read another user's data, and a signed `user.deleted` webhook removes all rows for that `sub`.

## Linked User Stories

- [`US-0001`: Sign in through identity-service](../../user_stories/accepted/us-0001-sign-in-through-identity-service.md)
- [`US-0002`: Account deletion purges my data](../../user_stories/accepted/us-0002-account-deletion-purges-my-data.md)
- [`US-0042`: Deduplicate concurrent token refreshes and recover gracefully when a session expires](../../user_stories/accepted/us-0042-single-flight-token-refresh-and-graceful-session-expiry.md)
- [`US-0044`: Sign in to Movie Ranking exclusively with Google via OIDC idp_hint and per-client auth policy](../../user_stories/accepted/us-0044-sign-in-exclusively-with-google-via-oidc-idp-hint.md)
- [`US-0073`: Preserve BFF session cookie clearing on 401 refresh failure, pool outbound HTTP clients, and type all OpenAPI contracts](../../user_stories/accepted/us-0073-preserve-bff-cookie-clearing-on-401-pool-http-clients-and-type-all-openapi-contracts.md)

## Implementing Backlog Tasks

- [`TASK-0004`: Cookie BFF auth routes, CSRF enforcement & user.deleted webhook (G1, G8)](../../backlog/complete/0004-bff-session-helper.md)
- [`TASK-0010`: React + TypeScript + Vite web frontend & OpenAPI codegen](../../backlog/complete/0010-react-vite-web-frontend-and-openapi-types.md)
- [`TASK-0016`: CDK ECR container Lambda, movies-2 domain & deploy pipeline](../../backlog/complete/0016-cdk-ecr-movies-2-domain-and-deploy-pipeline.md)
- [`TASK-0018`: Production cutover to movies.stephenmccray.com & v1 retirement](../../backlog/complete/0018-production-movies-domain-cutover-and-v1-retirement.md)
- [`TASK-0039`: Single-flight token refresh mutex and graceful session-expiry recovery](../../backlog/complete/0039-single-flight-token-refresh-and-graceful-session-expiry-recovery.md)
- [`TASK-0043`: Google-only sign-in via OIDC idp_hint=google and per-client identity-service policy](../../backlog/complete/0043-google-only-signin-via-oidc-idp-hint-and-client-policy.md)
- [`TASK-0073`: Fix Auth BFF 401 cookie clearing, pool outbound httpx clients, add RFC 7807 ValidationProblem, and type all OpenAPI responses](../../backlog/complete/0073-fix-auth-bff-401-cookie-clearing-pool-httpx-clients-and-type-openapi-responses.md)
