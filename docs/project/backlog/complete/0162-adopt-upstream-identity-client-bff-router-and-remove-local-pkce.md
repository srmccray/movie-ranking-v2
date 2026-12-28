---
id: '0162'
title: "Replace local Cookie BFF and PKCE with upstream identity_client.build_bff_router"
status: Complete
created: 2026-12-28
prs:
  - "#275"
persona: Robin
target_bc: composition
dependencies:
  - TASK-0161
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0014
  - ADR-0015
  - ADR-0016
governing_prds:
  - PRD-0017
governing_stories:
  - US-0162
---

# TASK-0162: Replace local Cookie BFF and PKCE with upstream identity_client.build_bff_router

## Summary
Replace the pre-extraction local Cookie BFF (`src/composition/auth_bff.py`) and PKCE helpers (`src/core/pkce.py`) with `identity_client.build_bff_router` (`v0.4.0`):

1. **Settings & ACL (`src/core/config.py`, `src/composition/auth_acl.py`, `src/composition/app.py`)**:
   - Add `identity_owner_emails: str = ""` to `Settings`.
   - Build `BFFConfig` with `cookie_prefix="mr"`, `legacy_refresh_cookie_paths=("/api/v1/auth/refresh",)`, and `owner_emails=parse_owner_emails(settings.identity_owner_emails) or None`.
   - Wire `create_bff_principal_dependency` and `build_bff_router` in `composition/app.py`; delete `src/composition/auth_bff.py` and `src/core/pkce.py`.
2. **OpenAPI & Frontend `MeResponse` (`web/src/api/client.ts`, `App.tsx`, `testHelpers.ts`)**:
   - Regenerate `web/openapi.json` and `web/src/api/schema.generated.ts` (`BFFUserResponse` with `sub` instead of `owner_id`).
   - Update `MeResponse`, `App.tsx` (`me.email ?? me.sub`), `docs/reference/api-endpoints.md`, and `adr-0016`.

## Verification Scope
- Update `tests/test_bdd_auth.py` (including `/api/v1/auth/resume` and `identity_owner_emails` 403 checks) and `tests/test_pkce_properties.py` (pointing at `identity_client`).
- Run full Python, Web, Playwright E2E, Infra, and `build-docs` preflight.

## Generative Property Invariants & Mutation Testing Scope
- Remove `src/core/pkce.py` and `tests/test_pkce_properties.py` from `[tool.mutmut]` while continuing Hypothesis property verification against `identity_client`.

## Definition of Done
1. Local `auth_bff.py` and `pkce.py` are deleted; `/api/v1/auth/*` runs exclusively through `identity_client.build_bff_router`.
2. Full preflight, OpenAPI parity (`export_openapi.py --check`), and Playwright E2E pass.
