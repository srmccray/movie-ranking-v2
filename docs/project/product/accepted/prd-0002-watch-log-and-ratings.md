---
id: '0002'
title: Watch Log, Ratings, and Rewatch History
status: Accepted
created: 2026-12-20
target_persona: Sam
component: library
---

# PRD-0002 — Watch Log, Ratings, and Rewatch History

## Who this is for

- **Sam**: Search TMDB, quick-add a movie as seen, rate 1-5, list, edit and delete.

## What the person cannot do today

- Logging a movie is slow and multi-step.
- No v2 library of watched movies.

## What good looks like

1. Quick-add: search TMDB, tap, pick `1–5` rating and watch date (`watched_at`, defaulting to today), done.
2. Full rewatch history (`ADR-0025`): logging a repeat viewing appends a new `WatchEvent` without overwriting earlier watch dates or ratings; editing fixes a specific watch; deleting removes a watch or entire entry.
3. List with deterministic pagination; movie metadata cached from TMDB behind `MovieMetadataPort`.

## What this does not do

- Social, recommendations, or multi-user sharing.
- Per-watch text notes and custom tags (explicitly deferred post-MVP to `PRD-0010`).

## Checkable Outcomes

1. A movie can be found and logged with `watched_at` and rating `1–5` via the public API in two calls.
2. Recording a rewatch appends a second `WatchEvent` and updates the library summary rating while preserving the earlier watch date and rating.
3. Editing a specific watch fixes its date or rating without increasing the watch count.
4. List endpoint pages deterministically and works offline with a fake TMDB adapter.

## Linked User Stories

- [`US-0003`: Quick-add a movie I just watched](../../user_stories/accepted/us-0003-quick-add-a-movie-i-just-watched.md)
- [`US-0004`: Browse and manage my library](../../user_stories/accepted/us-0004-browse-and-manage-my-library.md)
- [`US-0012`: Record rewatches and watch dates](../../user_stories/accepted/us-0012-record-rewatches-and-watch-dates.md)

## Implementing Backlog Tasks

- [`TASK-0007`: Catalog port & WatchEvent library backend slice](../../backlog/complete/0007-catalog-and-watch-event-library-slice.md)
- [`TASK-0010`: React + TypeScript + Vite web frontend & OpenAPI codegen](../../backlog/complete/0010-react-vite-web-frontend-and-openapi-types.md)
