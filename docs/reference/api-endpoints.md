---
title: API Endpoints Reference
diataxis_type: reference
---

# API Endpoints Reference

All errors follow **RFC 7807** (`application/problem+json`) with `X-Request-ID` correlation. Authenticated routes accept either Cookie BFF sessions (`mr_access_token` `HttpOnly` cookie + `X-CSRF-Token` header on unsafe methods) or `Authorization: Bearer <EdDSA JWT>` (`ADR-0016`).

## System & Auth BFF (`/api/v1/auth/*`)
| Method & Path | Auth | Description |
|---|---|---|
| `GET /healthz?check_db=true` | Public | Liveness & optional DB readiness probe |
| `GET /api/v1/auth/login?return_to=/` | Public | Sets signed PKCE state cookie & redirects to `identity-service` |
| `GET /api/v1/auth/callback` | Public | Exchanges code + PKCE verifier; sets `HttpOnly` session cookies & `csrf_token` |
| `POST /api/v1/auth/refresh` | Refresh Cookie + CSRF | Rotates `mr_access_token`, `mr_refresh_token`, and `csrf_token` |
| `POST /api/v1/auth/logout` | CSRF | Clears session cookies (`204`) |
| `GET /api/v1/auth/me` | Required | Returns `{owner_id, email}` |
| `POST /api/v1/webhooks/identity` | `X-Identity-Signature` | Idempotent `user.deleted` purge receiver |

## Catalog, Library & WatchEvents
| Method & Path | Auth | Description |
|---|---|---|
| `GET /api/v1/movies/search?q=...&page=1` | Required | Search TMDB / fake catalog enriched with caller's library summary |
| `POST /api/v1/library/watches` | Required | Log initial watch or append rewatch (`watched_at`, `rating 1..5`) |
| `GET /api/v1/library?page=1&page_size=20&sort=recent` | Required | Paginated owner library (`recent`, `rating`, `title`) |
| `GET /api/v1/library/{entry_id}` | Required | Entry detail with newest-first `watches` |
| `PATCH /api/v1/library/watches/{watch_id}` | Required | Edit specific watch `rating` or `watched_at` without adding rewatch |
| `DELETE /api/v1/library/watches/{watch_id}` | Required | Remove watch (and parent entry if sole watch) |
| `DELETE /api/v1/library/{entry_id}` | Required | Remove entry and all watches |

## Viewing Analytics & Imports
| Method & Path | Auth | Description |
|---|---|---|
| `GET /api/v1/analytics/stats` | Required | Unique movies, total watches, rewatches, avg rating, runtime, streak |
| `GET /api/v1/analytics/activity` | Required | Rolling-year daily `watched_at` counts |
| `GET /api/v1/analytics/genres` | Required | Genre watch counts & average ratings |
| `GET /api/v1/analytics/ratings` | Required | `1..5` rating distribution |
| `POST /api/v1/imports/prime/preview` | Required | Upload Prime CSV, filter TV episodes, propose TMDB matches |
| `POST /api/v1/imports/prime/commit` | Required | Idempotently commit reviewed Prime watches |
| `POST /api/v1/imports/v1-migration` | Required | Idempotently import verified v1 JSON bundle |
| `GET /api/v1/imports/v1-migration/verify` | Required | Compute persisted `movie_count`, `ranking_count`, and SHA-256 checksum |
