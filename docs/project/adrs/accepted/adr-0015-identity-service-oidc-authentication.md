---
id: ADR-0015
title: "Authenticate Exclusively via identity-service (OIDC + PKCE, Offline JWT Verification)"
status: Accepted
domain: "Identity & Security"
date: '2026-12-20'
---

# ADR-0015: Authenticate Exclusively via identity-service (OIDC + PKCE, Offline JWT Verification)

## Status
Accepted

## Context
Movie Ranking v2 integrates `identity-service` from day one; v1 local passwords and Google OAuth tables are dropped.

## Decision
Zero local user or password tables. Login uses OIDC Authorization Code + `S256` PKCE against client `movie-ranking-web`. The API verifies `EdDSA` (`Ed25519`) JWTs offline via `identity-client` (`JWTVerifier`, `create_principal_dependency`, `require_permission`). Data ownership is keyed by `owner_id = sub`. A signed `user.deleted` webhook (`verify_webhook_signature`) purges that owner's rows. Always prefer `identity-client`; surface missing capabilities as SDK/identity-service changes rather than working around them.

## Consequences
- Single source of identity with zero per-request identity DB calls. Login requires `identity-service`; API request verification works offline via cached JWKS.
