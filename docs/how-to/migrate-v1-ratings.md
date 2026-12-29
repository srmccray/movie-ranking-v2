---
title: Migrate v1 Neon Ratings
diataxis_type: how-to
---

# How to Migrate v1 Neon Ratings

> **Production Cutover Complete (`Milestone 7`) & Endpoint Archival (`TASK-0168`, `TASK-0173`)**: All 54 single-user v1 rankings were migrated to `https://movies.stephenmccray.com`, and the legacy v1 AWS stack, Neon database, and `srmccray/movie-ranking` repository have been retired. The `v1-migration` API routes (`/api/v1/imports/v1-migration*`) are **dormant/archived in production** (omitted from the production router and OpenAPI schema by default); set `ENABLE_V1_MIGRATION=true` only when running an explicit non-production or maintenance replay. `src/imports/` and `scripts/{export_v1_ratings,migrate_v1_to_v2}.py` remain intact for auditability.

Move your existing single-user v1 rankings from the v1 Neon database into Movie Ranking v2 idempotently under your new `identity-service` user (`PRD-0005`, `ADR-0023`).

## 1. Sign In as Your New v2 User
Sign in to Movie Ranking v2 via `identity-service` and grab an `ACCESS_TOKEN` (or export first with `--dry-run` before uploading). No `identity-service` user-table migration is required.

## 2. Dry-Run Export from v1 Neon
```bash
uv run python scripts/migrate_v1_to_v2.py \
  --v1-database-url "$V1_NEON_DATABASE_URL" \
  --tmdb-api-key "$TMDB_API_KEY" \
  --save-bundle /tmp/v1-export.json \
  --dry-run
```
This reads the v1 database read-only, auto-selects the sole v1 user, resolves any manual `tmdb_id IS NULL` rows via TMDB search (or flags unresolved rows), and computes the canonical SHA-256 checksum over `(tmdb_id, rating, rated_at)`.

## 3. Apply & Verify Parity
```bash
uv run python scripts/migrate_v1_to_v2.py \
  --bundle /tmp/v1-export.json \
  --v2-base-url https://movies.stephenmccray.com \
  --token "$ACCESS_TOKEN" \
  --apply
```
During upload, `POST /api/v1/imports/v1-migration` **re-pulls fresh TMDB movie stats, credits (`director`, `top_cast`), financials, and posters** while preserving your exact v1 `rating` and `rated_at` -> `watched_at` (`source = "v1_migration"`), then asserts `GET /api/v1/imports/v1-migration/verify` matches the manifest counts and SHA-256 checksum. Re-running `--apply` skips duplicates cleanly.
