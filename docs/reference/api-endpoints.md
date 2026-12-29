---
title: API Endpoints Reference
diataxis_type: reference
---

# API Endpoints Reference

All errors follow **RFC 7807** (`application/problem+json`) with `X-Request-ID` correlation. Authenticated routes accept either Cookie BFF sessions (`mr_access_token` `HttpOnly` cookie + `X-CSRF-Token` header on unsafe methods) or `Authorization: Bearer <EdDSA JWT>` (`ADR-0016`).

> **Note (Milestone 14 Route Consolidation)**: Legacy entry routes (`GET /api/v1/library`, `GET/DELETE /api/v1/library/{entry_id}`) and legacy analytics routes (`GET /api/v1/analytics/{stats,activity,genres,ratings}`) were retired in Milestone 14 (`TASK-0075`, `TASK-0076`) in favor of `/api/v1/library/watches*` and `/api/v1/analytics/{dashboard,drilldown,wrapped}`.

## System & Auth BFF (`/api/v1/auth/*`)
| Method & Path | Auth | Description |
|---|---|---|
| `GET /healthz?check_db=true` | Public | Liveness & optional Neon DB readiness probe |
| `GET /api/v1/auth/login?return_to=/` | Public | Sets signed PKCE state cookie & redirects to `identity-service` with `idp_hint=google` |
| `GET /api/v1/auth/callback` | Public | Exchanges code + PKCE verifier; sets `HttpOnly` session cookies & `csrf_token` |
| `GET /api/v1/auth/resume?return_to=/` | Public | Silently refreshes session via `mr_refresh_token` or redirects to `/api/v1/auth/login` |
| `POST /api/v1/auth/refresh` | Refresh Cookie + CSRF | Rotates `mr_access_token`, `mr_refresh_token`, and `csrf_token` |
| `POST /api/v1/auth/logout` | CSRF | Clears session cookies (`204`) |
| `GET /api/v1/auth/me` | Required | Returns `BFFUserResponse` (`{sub, email, roles, ws_id, ws_role, perms}`) |
| `POST /api/v1/webhooks/identity` | `X-Identity-Signature` | Idempotent `user.deleted` purge receiver |

## Catalog, Library & WatchEvents
| Method & Path | Auth | Description |
|---|---|---|
| `GET /api/v1/movies/search?q=...&page=1` | Required | Search TMDB / fake catalog enriched with caller's library summary (`watch_count`, `current_rating`) and Watchlist status (`on_watchlist`) |
| `POST /api/v1/library/watches` | Required | Log watch/rewatch (`tmdb_id`, half-star `rating 0.5..5.0`, optional `watched_at`, `has_exact_date`, `notes`, `would_not_rewatch`, `watch_format` [`theater \| home \| airplane`], `standout_aspects`, `watched_with`, `recommended_by`, `is_favorite`, `tags`) |
| `GET /api/v1/library/watches` | Required | Paginated per-watch feed (`page`, `page_size`, `sort` [`recent \| oldest \| rating \| title \| year`], `q`, `rating`, `min_rating`, `genre_id`, `rewatches_only`, `favorites_only`, `tag`, `watched_with`, `watch_format` [`theater \| home \| airplane`], `standout_aspect`, `has_exact_date`, `missing` [`format \| companions \| notes_or_aspects \| undated_or_migrated`], `exclude_would_not_rewatch`) |
| `GET /api/v1/library/rewatch-pick` | Required | Picks a random eligible rewatch (`4+ ★` by default, excluding `would_not_rewatch` entries) |
| `GET /api/v1/library/vocabulary` | Required | Owner-scoped `{tags, watched_with, watchlist_tags, recommended_by}` frequencies ordered by usage count descending |
| `POST /api/v1/library/vocabulary/rename` | Required | Transactionally rename or merge a `person` or `tag` token across `Movies` and `Watchlist` |
| `POST /api/v1/library/vocabulary/delete` | Required | Transactionally delete a `person` or `tag` token across `Movies` and `Watchlist` |
| `GET /api/v1/library/export` | Required | Download owner-scoped Personal Data Vault backup (`?format=json` nested bundle or `?format=csv` RFC 4180 CSV) |
| `GET /api/v1/library/movies/{movie_id}` | Required | Rich movie detail drawer payload served strictly from Postgres (`0` outbound TMDB calls), including Watchlist provenance (`watchlist_id`, `recommended_at`, `recommended_by`, `recommendation_notes`) when saved |
| `PATCH /api/v1/library/watches/bulk` | Required | Transactional batch update (`watch_format`, `add_standout_aspects`, `add_tags`, `add_watched_with`, `is_favorite`, `would_not_rewatch`) across 1–100 owner watches |
| `PATCH /api/v1/library/watches/{watch_id}` | Required | Edit specific watch `rating`, `watched_at`, `has_exact_date`, `notes`, `would_not_rewatch`, `watch_format`, `standout_aspects`, `watched_with`, `recommended_by`, `is_favorite`, or `tags` |
| `DELETE /api/v1/library/watches/{watch_id}` | Required | Remove watch (and parent entry if sole watch) |
| `GET /api/v1/library/rankings` | Required | Scoped `#1..#N` personal leaderboard (`year`, `genre_id`) with automatic tier seeding |
| `POST /api/v1/library/rankings/seed` | Required | Explicitly tier-seed unranked watched movies into `movie_ranks` |
| `GET /api/v1/library/rankings/next-duel` | Required | Next binary-insertion duel pair (`exclude=idA:idB` session skips) |
| `POST /api/v1/library/rankings/duels` | Required | Record head-to-head duel winner or skip matchup (`left_movie_id`, `right_movie_id`, `winner_movie_id`, `skipped`) |
| `PATCH /api/v1/library/rankings/{movie_id}` | Required | Manually move a ranked movie to `new_position` (`1..N`) |

## Watchlist & Recommendations (`/api/v1/library/watchlist*`)
| Method & Path | Auth | Description |
|---|---|---|
| `GET /api/v1/library/watchlist` | Required | Paginated Watchlist feed with derived `is_watched` state (`status=unwatched\|watched\|all` defaulting to `unwatched`, `sort=recent\|oldest\|tmdb_rating\|runtime\|title\|year`, `q`, `genre_id`, `tag`, `recommended_by`) and filtered `unwatched_total` / `watched_total` counts |
| `GET /api/v1/library/watchlist/pick` | Required | Picks a random unwatched Watchlist candidate matching optional `q`, `genre_id`, `tag`, or `recommended_by` filters (`404` when none match) |
| `POST /api/v1/library/watchlist` | Required | Add recommendation (`201`) or merge `+1 Recommender` / tags / notes (`200`) for an unseen movie; returns `409 Conflict` if already in caller's watched library |
| `PATCH /api/v1/library/watchlist/bulk` | Required | Transactional batch update (`add_recommended_by`, `add_tags`, or `delete=true`) across 1–200 owner-scoped Watchlist entries |
| `PATCH /api/v1/library/watchlist/{watchlist_id}` | Required | Edit recommendation `recommended_at`, `recommended_by`, `tags`, or `notes` |
| `DELETE /api/v1/library/watchlist/{watchlist_id}` | Required | Remove recommendation from caller's Watchlist |

## Viewing Analytics, Wrapped & v1 Migration
| Method & Path | Auth | Description |
|---|---|---|
| `GET /api/v1/analytics/dashboard?scope=all\|rolling_12m\|year&year=YYYY` | Required | Single-query M1–M7 Bento analytics payload (dynamic `available_years`, KPIs, rhythm, bell curve, decades, critic calibration, poster-anchored auteurs/cast, companions, budget scale, formats, runtime, language, tags, and `recommendations` Watched/Unwatched split + Top Recommenders) from Postgres |
| `GET /api/v1/analytics/drilldown?kind=genre\|director\|cast\|decade\|tag\|day\|rating\|month\|weekday\|format\|platform\|aspect\|runtime\|language\|companion\|budget_tier\|kpi\|recommender\|recommendation&value=...&scope=all\|rolling_12m\|year&year=YYYY` | Required | Time-scoped watched & Watchlist film breakdown across all 19 analytics dimensions (`0` TMDB calls) |
| `GET /api/v1/analytics/wrapped?year=YYYY&scope=year\|all` | Required | Deterministic 10-chapter Year in Review report (`available_years`, bookends, poster galleries, rhythm, 5-star hits, duds/tough watches, hot takes, crew/tags, world passport, archetype, podium) from Postgres (`0` TMDB calls) |
| `POST /api/v1/imports/v1-migration` | Required | **Dormant / Archived in production** (omitted from prod router & OpenAPI unless `ENABLE_V1_MIGRATION=true`); idempotently import verified v1 JSON bundle and re-pull fresh TMDB stats |
| `GET /api/v1/imports/v1-migration/verify` | Required | **Dormant / Archived in production** (omitted from prod router & OpenAPI unless `ENABLE_V1_MIGRATION=true`); compute persisted `movie_count`, `ranking_count`, and SHA-256 checksum |
