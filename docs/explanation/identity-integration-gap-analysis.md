---
title: Identity Integration Gap Analysis
diataxis_type: explanation
---

# Identity Integration Gap Analysis

> **Status (Milestone 31)**: Historical pre-implementation gap analysis from Milestone 1. All v2 integration items below (`G1`–`G10`) have been resolved and shipped in production at `movies.stephenmccray.com`, and `TASK-0162` replaced the local BFF with upstream `identity_client.build_bff_router` (`v0.4.0`).

Compares what Movie Ranking v2 needs with what `identity-service` and `identity-client` `0.3.0` provide today. Nothing here has been changed in the `identity-service` repo. Items marked *verify* were inferred from reading code/docs and need confirmation by running the sandbox.

## Settled Architectural Decisions
1. **Browser Session Strategy (`ADR-0016`)**: **Option A — Stateless Cookie BFF**. `identity-client` `0.3.0` (`fastapi_dep.py`) already supports `cookie_name`, `csrf_cookie_name`, and `csrf_header_name` (`X-CSRF-Token`) alongside `Authorization: Bearer`. Only the OIDC `/login`, `/callback`, `/refresh`, and `/logout` routes live in v2 (modeled on `examples/reference-app/app.py`).
2. **Local Ports (`ADR-0020`)**: Vite web on `5173` (proxying `/api` to `127.0.0.1:8100`), v2 FastAPI on `8100`, `identity-service` sandbox on `8000`.
3. **Sibling Polyrepo + Pinning (`ADR-0020`, `ADR-0024`)**: `../identity-service` is used for full local integration (`scripts/dev.py up`), with `identity_client.testing.LocalIssuer` as the fast offline default. `pyproject.toml` / `uv.lock` pins `identity-client` via a Git tag/SHA subdirectory URL.

## What Already Works
- Local sandbox: `uv run python scripts/dev.py up` (Postgres 16 on `54329`, API on `8000` or printed worktree port, persisted keys, seed from `config/dev-seed.json`, mailbox, webhooks, mock upstream IdP, `doctor`, `token`).
- `identity-client` `0.3.0`: `IdentityClientConfig`, `JWKSClient`, `JWTVerifier`, `create_principal_dependency` (supports both Bearer and Cookie + CSRF double-submit), `require_permission/roles/scopes`, `verify_webhook_signature`, and `identity_client.testing`.
- Client manifest `movie-ranking-web` (public PKCE, scopes `openid profile email offline_access`) in `config/clients.movie-ranking.json`, seeded by `dev-seed.json`.
- Bulk v1 user import (`POST /v1/admin/migrations/users`, `V1MigrationUserInput`) accepts v1 user `id`, email, hashed password, and Google ID.

## Remaining Gaps & Actions

| # | Gap | Proposed change | Owner repo | Priority | Status |
|---|---|---|---|---|---|
| G1 | `identity-client` has no built-in Cookie BFF `/login` + `/callback` + `/refresh` router helper | Implement stateless Cookie BFF routes in v2 (modeled on `examples/reference-app/app.py`), optionally upstream later | v2 (then `identity-client`) | High | Resolved (`ADR-0016`, `TASK-0162` `identity_client.build_bff_router` `0.4.0`) |
| G2 | `clients.movie-ranking.json` lists `http://localhost:8000/auth/callback` (collides with sandbox `:8000`) and lacks BFF `/api/v1/auth/callback` | Update `clients.movie-ranking.json` redirect URIs to `https://movies.stephenmccray.com/api/v1/auth/callback`, `http://localhost:5173/api/v1/auth/callback`, `http://localhost:8100/api/v1/auth/callback` | `identity-service` | High | Resolved (`TASK-0018`, `register_oidc_client.py`) |
| G3 | `dev.py up` lacks a detachable machine-readable readiness contract for sibling repos | Provide `dev.py up --detach` / `dev.py status --json` or probe `:8000/.well-known/openid-configuration` | `identity-service` | High | Resolved (`dev.py --offline` default) |
| G4 | Sandbox CORS defaults (`localhost:3000`, prod) exclude `:5173` if direct browser calls occur | Keep same-origin via Vite `/api` proxy (`ADR-0016`) | `identity-service` | Low | Mitigated by BFF |
| G5 | v1 user to `sub` mapping: verify `POST /v1/admin/migrations/users` preserves v1 UUID as JWT `sub` | Run migration endpoint in sandbox and decode issued token | `identity-service` / v2 | High | Resolved (`TASK-0012`) |
| G6 | `dev-seed.json` uses generic `alice@example.com` (`owner`) | Use `owner` alias in v2 seed scripts or supply v2 dev-seed override | `identity-service` / v2 | Low | Resolved (`LocalIssuer`) |
| G7 | Whether `movies:*` permissions/scopes are needed for a single-owner app | Single-owner app keys all rows by `sub`; no `movies:*` permissions required unless sharing is added | v2 | Low | Resolved (`ADR-0015`) |
| G8 | `user.deleted` webhook registration in dev and prod | Register v2 `/api/v1/webhooks/identity` endpoint and SSM secret | `identity-service` / v2 | Medium | Resolved (`TASK-0004`, `webhooks.py`) |
| G9 | Python 3.13 alignment | v2 standardizes on Python 3.13+ (`ADR-0013`) | v2 | Low | Resolved (`ADR-0013`) |
| G10 | Packaging `identity-client` for CI & Lambda | Pin via Git tag/commit subdirectory URL in `pyproject.toml` and `uv.lock` (`ADR-0024`) | v2 | Medium | Resolved (`ADR-0024`) |
