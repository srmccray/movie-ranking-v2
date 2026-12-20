---
title: Migrate v1 Neon Ratings
diataxis_type: how-to
---

# How to Migrate v1 Neon Ratings

Move your existing single-user v1 rankings from the v1 Neon database into Movie Ranking v2 idempotently (`PRD-0005`, `ADR-0023`).

## 1. Export Read-Only Bundle from v1 Neon
```bash
uv run python scripts/export_v1_ratings.py \
  --database-url "$V1_NEON_DATABASE_URL" \
  --email "you@example.com" \
  --out /tmp/v1-export.json
```
This computes a canonical SHA-256 checksum over `(tmdb_id, rating, rated_at)` without modifying the v1 database.

## 2. Import via v2 Public Frontdoor
Sign in as your `identity-service` user (obtaining a Bearer token or Cookie BFF session) and submit the bundle:
```bash
curl -fsS -X POST https://movies.stephenmccray.com/api/v1/imports/v1-migration \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  --data-binary @/tmp/v1-export.json
```
Each ranking becomes a `LibraryEntry` + initial `WatchEvent` (`watched_at = rated_at`, `source = "v1_migration"`). Re-running the same request skips duplicates cleanly.

## 3. Verify Parity
```bash
curl -fsS https://movies.stephenmccray.com/api/v1/imports/v1-migration/verify \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```
Confirm `movie_count`, `ranking_count`, and `sha256_checksum` match `/tmp/v1-export.json` `manifest`.
