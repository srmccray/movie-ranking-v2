---
id: '0073'
title: "Preserve BFF session cookie clearing on 401 refresh failure, pool outbound HTTP clients, and type all OpenAPI contracts"
status: Accepted
created: 2026-12-22
persona: "Robin"
target_bc: "composition"
feature: "FEAT-AUTH-73"
governing_prd: "PRD-0001"
scenarios:
  - "Failed BFF token refresh clears stale session cookies on the actual 401 response"
  - "Outbound TMDB and OIDC requests reuse lifespan-pooled httpx.AsyncClient instances"
  - "All endpoints return typed Pydantic response models and RFC 7807 ValidationProblem 422 errors"
---

# US-0073 — Preserve BFF session cookie clearing on 401 refresh failure, pool outbound HTTP clients, and type all OpenAPI contracts

## Governing PRD
- [`PRD-0001: Identity Service Sign-In`](../../product/accepted/prd-0001-identity-service-sign-in.md)

## User Story

**As a** Robin,
**I want** failed BFF refresh responses to preserve `Set-Cookie` deletion headers, outbound HTTP calls to reuse lifespan-managed connection pools, validation errors to emit RFC 7807 `ValidationProblem` payloads, and all endpoints to expose strict Pydantic OpenAPI schemas,
**So that** stale browser cookies never linger after refresh rejection and generated TypeScript contracts match every API response and enum.

## Acceptance Criteria

```gherkin
Scenario: Failed BFF token refresh clears stale session cookies on the actual 401 response
  Given an authenticated browser holds stale session cookies and submits POST /api/v1/auth/refresh that is rejected by the identity service
  When the BFF raises UnauthorizedProblem
  Then the 401 application/problem+json response includes Set-Cookie deletion headers for the session cookies

Scenario: Outbound TMDB and OIDC requests reuse lifespan-pooled httpx.AsyncClient instances
  Given the FastAPI application starts up with its lifespan handler
  When multiple TMDB metadata or OIDC token requests execute
  Then they reuse the shared lifespan-managed httpx.AsyncClient rather than opening a new client per request

Scenario: All endpoints return typed Pydantic response models and RFC 7807 ValidationProblem 422 errors
  Given requests to /healthz, /api/v1/auth/me, /api/v1/webhooks/identity, and library endpoints
  When inspecting OpenAPI schemas or triggering 422 validation errors
  Then responses use explicit Pydantic DTOs with strict WatchFormat and WatchSource literals and emit title "Validation Error"
```
