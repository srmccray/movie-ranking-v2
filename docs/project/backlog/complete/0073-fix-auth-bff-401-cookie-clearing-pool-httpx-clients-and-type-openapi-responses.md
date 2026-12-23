---
id: '0073'
title: "Fix Auth BFF 401 cookie clearing, pool outbound httpx clients, add RFC 7807 ValidationProblem, and type all OpenAPI responses"
status: Complete
prs: ["#122"]
created: 2026-12-22
persona: Robin
target_bc: composition
dependencies:
  - TASK-0039
governing_adrs:
  - ADR-0013
  - ADR-0016
  - ADR-0017
governing_prds:
  - PRD-0001
governing_stories:
  - US-0073
---

# TASK-0073: Fix Auth BFF 401 cookie clearing, pool outbound httpx clients, add RFC 7807 ValidationProblem, and type all OpenAPI responses

## Summary
1. **Preserve `Set-Cookie` clear headers on `401` refresh rejection**: Fix `src/composition/auth_bff.py` and `src/core/errors.py` so cookie deletion headers survive `ProblemException` handling instead of being dropped by a fresh `JSONResponse`; type `current_principal_dep` properly without `# type: ignore[arg-type]`.
2. **Lifespan HTTP Connection Pooling & Centralized UTC Time**: Manage shared `httpx.AsyncClient` instances in FastAPI lifespan across `TmdbMovieMetadataAdapter` and `auth_bff.py`; centralize the 5 duplicate `normalize_utc` helpers into `src/core/time.py`.
3. **RFC 7807 `ValidationProblem` & Typed OpenAPI Schemas**: Add `ValidationProblem(ProblemException)` (`422`) replacing raw `HTTPException(422)` / deprecated `HTTP_422_UNPROCESSABLE_ENTITY` in `library/router.py` & `library/bulk_router.py` and catch invalid `OwnerId` in `composition/webhooks.py`; add Pydantic `response_model` DTOs for `/healthz`, `/api/v1/auth/me`, and `/api/v1/webhooks/identity`, tighten `WatchFormat | None` and `WatchSource` fields in `src/library/schemas.py`, and regenerate `web/openapi.json` + `web/src/api/schema.generated.ts`.

## Generative Property Invariants & Mutation Testing Scope
- Hypothesis `@given(...)` property tests on `core.time.normalize_utc` and `core.time.utc_date` across timezone-naive and timezone-aware inputs (`>= 80%` `mutmut` kill score across `core`, `library.domain`, and `imports.domain`).
- Frontdoor tests for multi-header `Set-Cookie` clearing on `401` refresh rejection, lifespan `httpx.AsyncClient` reuse, RFC 7807 `ValidationProblem` `422` payloads, and OpenAPI schema parity.

## Definition of Done
1. Failed `/api/v1/auth/refresh` returns `401` with `Set-Cookie` clear headers present; `ValidationProblem` emits RFC 7807 `422` responses; `mypy`, `ruff`, `pytest`, and OpenAPI sync pass cleanly.
