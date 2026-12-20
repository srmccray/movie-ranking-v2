---
id: '0004'
title: Amazon Prime Watch-History Import
status: Accepted
created: 2026-12-20
target_persona: Sam
component: imports
---

# PRD-0004 — Amazon Prime Watch-History Import

## Who this is for

- **Sam**: CSV upload, match, review, add or skip.

## What the person cannot do today

- Re-entering Prime Video history by hand is tedious.

## What good looks like

1. Upload CSV; each row is matched to a TMDB movie while preserving the CSV watch date.
2. Review each match: add, change match, or skip; repeat viewings on new dates append a `WatchEvent` (`source='prime_import'`).
3. Re-uploading the exact same CSV is idempotent.

## What this does not do

- Other import sources (Netflix, Letterboxd).

## Checkable Outcomes

1. A sample CSV fixture produces expected proposed matches with watch dates via the public API.
2. Skipped rows create no watches; re-uploading the same CSV creates no duplicate `WatchEvent` rows.
3. Malformed CSV returns a clear `4xx` problem response.

## Linked User Stories

- [`US-0006`: Import Prime Video history](../../user_stories/accepted/us-0006-import-prime-video-history.md)

## Implementing Backlog Tasks

- [`TASK-0006`: Amazon Prime CSV import & v1 Neon export/import API](../../backlog/complete/0006-v1-export-script-and-import-api.md)
- [`TASK-0010`: React + TypeScript + Vite web frontend & OpenAPI codegen](../../backlog/complete/0010-react-vite-web-frontend-and-openapi-types.md)
