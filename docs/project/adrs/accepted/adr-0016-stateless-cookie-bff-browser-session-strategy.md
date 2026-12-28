---
id: ADR-0016
title: "Browser Session Strategy: Stateless Cookie Backend-for-Frontend (BFF)"
status: Accepted
domain: "Identity & Security"
date: '2026-12-20'
---

# ADR-0016: Browser Session Strategy: Stateless Cookie Backend-for-Frontend (BFF)

## Status
Accepted

## Context
Browser tokens in `localStorage` expose long-lived credentials to XSS, while memory-only SPA tokens force OIDC redirects on weekly return visits. `identity-client` `0.3.0` already includes `create_principal_dependency(..., cookie_name=..., csrf_cookie_name=..., csrf_header_name=...)`.

## Decision
Adopt **Option A: Stateless Cookie BFF** on the FastAPI backend:
1. FastAPI mounts upstream `identity_client.build_bff_router` (`v0.4.0`), exposing `/api/v1/auth/login`, `/api/v1/auth/callback`, `/api/v1/auth/resume`, `/api/v1/auth/refresh`, `/api/v1/auth/logout`, and `/api/v1/auth/me` (`BFFUserResponse`).
2. `/login` stores PKCE `code_verifier`, `state`, and a validated relative `return_to` path in a 5-minute HMAC-signed `HttpOnly; SameSite=Lax` cookie (stateless across Lambda instances).
3. `/callback`, `/resume`, and `/refresh` exchange codes/tokens at `identity-service` `/oauth/token` and set `HttpOnly; Secure; SameSite=Lax` cookies for `mr_access_token` and rotating `mr_refresh_token` (`Path=/api/v1/auth`, clearing legacy `/api/v1/auth/refresh`), plus a readable `csrf_token` cookie (`Path=/`).
4. API routes use `identity-client`'s `create_bff_principal_dependency` enforcing `X-CSRF-Token` double-submit on unsafe cookie-authenticated methods and optional `identity_owner_emails` allowlisting, while retaining `Authorization: Bearer` (CSRF-exempt) for CLI scripts and blackbox API tests.
5. CloudFront in production and Vite's `/api` proxy (`localhost:5173 -> 127.0.0.1:8100`) locally keep web and API same-origin with zero CORS needed.

## Consequences
- Tokens never touch browser JavaScript; weekly return visits refresh silently via cookie; blackbox Bearer tests stay simple. Requires `http://localhost:5173/api/v1/auth/callback` and `https://movies.stephenmccray.com/api/v1/auth/callback` in `identity-service` client config.
