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

1. One-time, idempotent migration of the single user's v1 movies and rankings.
2. Export from v1 to a versioned JSON file; import through the v2 public import API mapped to the identity `sub` as `LibraryEntry` + initial `WatchEvent(watched_at=rated_at, rating=rating, source='v1_migration')`.
3. Preserve rating, `rated_at` -> `watched_at`, and TMDB identity.

## What this does not do

- Migrating v1 users, passwords or OAuth state (`identity-service` owns users).
- Ongoing sync with v1.

## Checkable Outcomes

1. Row counts of movies and initial watches match v1 movies and rankings exactly after import.
2. Re-running the import changes nothing.
3. Per-movie rating and `watched_at` checksum matches v1 `rated_at`.
4. Verified in local sandbox that v1 user UUID maps to JWT `sub` (`TASK-0005`).

## Linked User Stories

- [`US-0007`: Migrate my v1 ratings](../../user_stories/accepted/us-0007-migrate-my-v1-ratings.md)

## Implementing Backlog Tasks

- [`TASK-0005`: Verify v1 user id becomes the JWT sub (G5)](../../backlog/proposed/0005-verify-v1-sub-mapping.md)
- [`TASK-0006`: Amazon Prime CSV import & v1 Neon export/import API](../../backlog/complete/0006-v1-export-script-and-import-api.md)
