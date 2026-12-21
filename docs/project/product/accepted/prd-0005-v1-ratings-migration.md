---
id: '0005'
title: v1 Ratings Migration
status: Accepted
created: 2026-12-20
target_persona: Sam
component: imports
---

# PRD-0005 — v1 Ratings Migration

## Who this is for

- **Sam**: One-time idempotent migration of the single user's v1 Neon ratings into v2.

## What the person cannot do today

- Years of v1 ratings live only in the v1 Neon database.

## What good looks like

1. One-time, idempotent migration of the sole v1 user's movies and rankings onto a freshly registered `identity-service` user in v2.
2. Read-only v1 Neon export auto-selects the sole user, resolves or flags any manual `tmdb_id IS NULL` rows, and uploads via `scripts/migrate_v1_to_v2.py` (`--dry-run` / `--apply`) to `POST /api/v1/imports/v1-migration`.
3. During import, v2 **re-pulls fresh TMDB movie stats and credits** (`MovieMetadataPort.get_movie`) while preserving exact v1 `rating` and `rated_at` -> `watched_at` (`source='v1_migration'`).

## What this does not do

- Migrating v1 users, passwords, or OAuth state (`identity-service` owns fresh user sign-up).
- Ongoing sync with v1.

## Checkable Outcomes

1. Row counts of movies and initial watches match v1 movies and rankings after import.
2. Re-running the import changes nothing.
3. Per-movie rating and `watched_at` checksum matches v1 `rated_at` via `GET /api/v1/imports/v1-migration/verify`.
4. Migrated movies are enriched with fresh TMDB runtime, director, cast, and financial metadata.

## Linked User Stories

- [`US-0007`: Migrate my v1 ratings](../../user_stories/accepted/us-0007-migrate-my-v1-ratings.md)
- [`US-0017`: Migrate v1 ratings with live TMDB enrichment](../../user_stories/accepted/us-0017-migrate-v1-ratings-with-live-tmdb-enrichment.md)

## Implementing Backlog Tasks

- [`TASK-0006`: v1 Neon export/import API](../../backlog/complete/0006-v1-export-script-and-import-api.md)
- [`TASK-0012`: Rich TMDB metadata & live-enriched v1 migration](../../backlog/complete/0012-rich-tmdb-metadata-and-v1-live-migration.md)
- [`TASK-0017`: Accessible loading spinners, concurrent TMDB enrichment & live v1 migration](../../backlog/complete/0017-accessible-loading-spinners-and-concurrent-v1-migration.md)
- [`TASK-0018`: Production cutover to movies.stephenmccray.com & v1 retirement](../../backlog/complete/0018-production-movies-domain-cutover-and-v1-retirement.md)
