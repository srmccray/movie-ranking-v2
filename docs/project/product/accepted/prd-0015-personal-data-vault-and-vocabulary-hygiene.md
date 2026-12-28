---
id: '0015'
title: Personal Data Vault Export and Vocabulary Hygiene
status: Accepted
created: 2026-12-27
target_persona: Sam
component: library
---

# PRD-0015 — Personal Data Vault Export and Vocabulary Hygiene

## Who this is for

- **Sam**: Download a complete JSON or CSV backup of all watched movies, watch events, and watchlist recommendations, and rename or merge accidental tag/person typos across the entire library.
- **Robin**: Quickly identify historical watches missing enrichment context so the archive stays complete and well-tested.

## What the person cannot do today

- There is no UI or API way to export all watched movies, watch events, and watchlist items to JSON or CSV.
- Typo tokens (`alice` vs `Alice`, `#scifi` vs `#sci-fi`) cannot be renamed or merged across `Movies` and `Watchlist` in one atomic operation.
- There is no filter to surface older watches missing format/platform, companions, or standout aspects/notes for backfill.

## What good looks like

1. Account menu provides 1-click **Export Library & Watchlist** downloads in `JSON` (full nested bundle) and `CSV` (watch log rows) covering all post-watch and watchlist fields.
2. Account menu provides **Manage People & Tags** to rename, merge, or remove tokens transactionally across `watched_with`, `recommended_by`, `library_entries.tags`, and `watchlist_entries.tags`.
3. `Movies` filter flyout includes **Missing Details** backfill filters (`Missing format/platform`, `Missing companions`, `Missing aspects/notes`, `Undated / Migrated`).

## What this does not do

- Does not re-introduce third-party CSV imports (Amazon Prime / Letterboxd).
- Does not create scheduled cloud backups outside on-demand browser downloads.

## Checkable Outcomes

1. `GET /api/v1/library/export?format=json` and `?format=csv` return downloadable owner-scoped backups containing every `WatchEvent` field (rating, platform, aspects, undated flag, companions, tags, notes) and `Watchlist` entries with HTTP `200`.
2. `POST /api/v1/library/vocabulary/rename` and `/delete` atomically update or remove matching people and tags across both `library` and `watchlist` tables and return affected counts.
3. `GET /api/v1/library/watches?missing=...` returns only watches matching the requested missing-detail criterion (`format`, `platform`, `companions`, `notes_or_aspects`, `undated_or_migrated`).
4. Account menu export, vocabulary manager, and backfill filters pass Playwright E2E and WCAG AA axe checks alongside updated Diataxis documentation.

## Linked User Stories

- [`US-0154`: Export full watched library, watch events, and watchlist as JSON or CSV](../../user_stories/accepted/us-0154-personal-data-vault-json-and-csv-export.md)
- [`US-0155`: Rename, merge, and delete people and tags transactionally across Movies and Watchlist](../../user_stories/accepted/us-0155-transactional-people-and-tag-vocabulary-manager.md)
- [`US-0156`: Filter watches by missing enrichment details and verify E2E and Diataxis documentation](../../user_stories/accepted/us-0156-missing-details-backfill-filters-e2e-and-diataxis-docs.md)

## Implementing Backlog Tasks

- [`TASK-0154`: Personal Data Vault JSON and CSV export endpoint and Account menu controls](../../backlog/complete/0154-personal-data-vault-json-and-csv-export.md)
- [`TASK-0155`: Transactional people and tag vocabulary rename/merge/delete API and Account manager flyout](../../backlog/complete/0155-transactional-people-and-tag-vocabulary-manager.md)
- [`TASK-0156`: Missing-details backfill filters, Playwright E2E WCAG AA suite, and Diataxis documentation refresh](../../backlog/complete/0156-missing-details-backfill-filters-e2e-and-diataxis-docs.md)
