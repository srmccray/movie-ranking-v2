---
title: API Endpoints Reference
diataxis_type: reference
---

# API Endpoints Reference

All errors follow **RFC 7807** (`application/problem+json`) with `X-Request-ID` correlation. Authenticated routes accept either Cookie BFF sessions (`mr_access_token` `HttpOnly` cookie + `X-CSRF-Token` header on unsafe methods) or `Authorization: Bearer <EdDSA JWT>` (`ADR-0016`).

## System & Auth BFF (`/api/v1/auth/*`)
| Method & Path | Auth | Description |
|---|---|---|
| `GET /healthz?check_db=true` | Public | Liveness & optional Neon DB readiness probe |
| `GET /api/v1/auth/login?return_to=/` | Public | Sets signed PKCE state cookie & redirects to `identity-service` with `idp_hint=google` |
| `GET /api/v1/auth/callback` | Public | Exchanges code + PKCE verifier; sets `HttpOnly` session cookies & `csrf_token` |
| `POST /api/v1/auth/refresh` | Refresh Cookie + CSRF | Rotates `mr_access_token`, `mr_refresh_token`, and `csrf_token` |
| `POST /api/v1/auth/logout` | CSRF | Clears session cookies (`204`) |
| `GET /api/v1/auth/me` | Required | Returns `{owner_id, email}` |
| `POST /api/v1/webhooks/identity` | `X-Identity-Signature` | Idempotent `user.deleted` purge receiver |

## Catalog, Library & WatchEvents
| Method & Path | Auth | Description |
|---|---|---|
| `GET /api/v1/movies/search?q=...&page=1` | Required | Search TMDB / fake catalog enriched with caller's library summary |
| `POST /api/v1/library/watches` | Required | Log watch/rewatch (`tmdb_id`, `rating 1..5`, optional `watched_at`, `notes`, `would_not_rewatch`, `watch_format` [`theater \| home \| airplane`], `watched_with`, `is_favorite`, `tags`) |
| `GET /api/v1/library/watches` | Required | Paginated per-watch feed (`page`, `page_size`, `sort` [`recent \| oldest \| rating \| title \| year`], `q`, `rating`, `min_rating`, `genre_id`, `rewatches_only`, `favorites_only`, `tag`, `watched_with`, `watch_format` [`theater \| home \| airplane`], `exclude_would_not_rewatch`) |
| `GET /api/v1/library/rewatch-pick` | Required | Picks a random eligible rewatch (`4+ ★` by default, excluding `would_not_rewatch` entries) |
| `GET /api/v1/library/vocabulary` | Required | Owner-scoped `{tags, watched_with}` frequencies ordered by usage count descending |
| `GET /api/v1/library/movies/{movie_id}` | Required | Rich movie detail drawer payload served strictly from Postgres (`0` outbound TMDB calls) |
| `GET /api/v1/library?page=1&page_size=20&sort=recent` | Required | Paginated owner library (`recent`, `rating`, `title`) |
| `GET /api/v1/library/{entry_id}` | Required | Entry detail with newest-first `watches` |
| `PATCH /api/v1/library/watches/bulk` | Required | Transactional batch update (`watch_format`, `add_tags`, `add_watched_with`, `is_favorite`, `would_not_rewatch`) across 1–100 owner watches |
| `PATCH /api/v1/library/watches/{watch_id}` | Required | Edit specific watch `rating`, `watched_at`, `notes`, `would_not_rewatch`, `watch_format`, `watched_with`, `is_favorite`, or `tags` |
| `DELETE /api/v1/library/watches/{watch_id}` | Required | Remove watch (and parent entry if sole watch) |
| `DELETE /api/v1/library/{entry_id}` | Required | Remove entry and all watches |

## Viewing Analytics, Wrapped & v1 Migration
| Method & Path | Auth | Description |
|---|---|---|
| `GET /api/v1/analytics/stats` | Required | Unique movies, total watches, rewatches, avg rating, runtime, streak |
| `GET /api/v1/analytics/activity` | Required | Rolling-year daily `watched_at` counts |
| `GET /api/v1/analytics/genres` | Required | Genre watch counts & average ratings |
| `GET /api/v1/analytics/ratings` | Required | `1..5` rating distribution |
| `GET /api/v1/analytics/dashboard?scope=all\|rolling_12m\|year&year=YYYY` | Required | Single-query M1–M7 Bento analytics payload (dynamic `available_years`, KPIs, rhythm, bell curve, decades, critic calibration, poster-anchored auteurs/cast, companions, budget scale, formats, runtime, language, tags) from Postgres |
| `GET /api/v1/analytics/drilldown?kind=genre\|director\|cast\|decade\|tag\|day\|rating\|month\|weekday\|format\|runtime\|language\|companion\|budget_tier&value=...&scope=all\|rolling_12m\|year&year=YYYY` | Required | Time-scoped watched film breakdown across all 14 analytics dimensions (`0` TMDB calls) |
| `GET /api/v1/analytics/wrapped?year=YYYY&scope=year\|all` | Required | Deterministic 10-chapter Year in Review report (`available_years`, bookends, poster galleries, rhythm, 5-star hits, duds/tough watches, hot takes, crew/tags, world passport, archetype, podium) from Postgres (`0` TMDB calls) |
| `POST /api/v1/imports/v1-migration` | Required | Idempotently import verified v1 JSON bundle and re-pull fresh TMDB stats |
| `GET /api/v1/imports/v1-migration/verify` | Required | Compute persisted `movie_count`, `ranking_count`, and SHA-256 checksum |
