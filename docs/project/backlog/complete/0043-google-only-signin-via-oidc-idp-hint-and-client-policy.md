---
id: '0043'
title: "Google-only sign-in via OIDC idp_hint=google and per-client identity-service policy"
status: Complete
prs:
  - "#63"
created: 2026-12-21
persona: Sam
target_bc: web
dependencies:
  - TASK-0004
  - TASK-0039
governing_adrs:
  - ADR-0014
  - ADR-0015
  - ADR-0016
  - ADR-0017
governing_prds:
  - PRD-0001
governing_stories:
  - US-0044
---

# TASK-0043: Google-only sign-in via OIDC idp_hint=google and per-client identity-service policy

## Summary
Adopt **Option B** for Google-only sign-in across the polyrepo boundary: keep `movie-ranking-v2` on standard OIDC `/oauth/authorize` (passing `idp_hint=google` and updating the UI to **"Continue with Google"**) while enforcing `allowed_auth_methods: ["google"]` declaratively on `movie-ranking-web` inside sibling `../identity-service`.

## Polyrepo Specification
1. **Sibling `../identity-service` Prerequisite**:
   - Add per-client `allowed_auth_methods` (default `["password", "google", "passkey"]`), set `["google"]` on `movie-ranking-web` in `config/clients.movie-ranking.json`, and expose it on `GET /v1/oidc/clients/{client_id}`.
   - Update `GET /oauth/authorize` to support `idp_hint=google`: preserve zero-redirect Silent SSO when an active `portal_session` already includes `"google"` in `amr`, otherwise initiate Google OAuth directly (1-click UX without showing the username/password form), render the Google-only portal view (`passwordAuthEnabled: false`) if `/login?client_id=movie-ranking-web` is loaded directly or on an OAuth error callback, and enforce `allowed_auth_methods` server-side when issuing authorization codes.
   - Ship, deploy, and re-seed `clients.movie-ranking.json` in `identity-service` before or alongside the `movie-ranking-v2` PR.
2. **`movie-ranking-v2` Changes (`src/core/config.py`, `src/composition/auth_bff.py`, `web/src/App.tsx`)**:
   - Add `identity_idp_hint: str = "google"` to `Settings` and include `idp_hint` (when non-empty) in `/oauth/authorize` query parameters inside `src/composition/auth_bff.py`—preserving a single pure OIDC path across `--offline`, Playwright `LocalIssuer` E2E (`scripts/e2e_harness.py`), and production.
   - Update the unauthenticated Sign-In card in `web/src/App.tsx` to display **"Continue with Google"** with an inline zero-dependency Google mark SVG and `"Redirecting to Google..."` loading state.

## Mutation & Property Scope
Backend BFF unit/BDD tests verifying `idp_hint=google` on `/api/v1/auth/login`, Vitest + Playwright E2E + `@axe-core/playwright` checks on `"Continue with Google"`, and cross-repo verification against `identity-service`.

## Definition of Done
1. Sibling `identity-service` enforces `allowed_auth_methods: ["google"]` and `idp_hint=google` (preserving Silent SSO) for `movie-ranking-web`.
2. `movie-ranking-v2` `/api/v1/auth/login` forwards `idp_hint=google` on `/oauth/authorize` and renders **"Continue with Google"** cleanly with 0 serious or critical Axe violations.
