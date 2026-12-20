---
id: ADR-0025
title: "LibraryEntry and WatchEvent Aggregate for Watch Dates and Rewatches"
status: Accepted
domain: "Domain Model"
date: '2026-12-20'
---

# ADR-0025: LibraryEntry and WatchEvent Aggregate for Watch Dates and Rewatches

## Status
Accepted

## Context
Sam wants to track movies seen with watch dates and `1–5` ratings, including rewatches over time, without losing prior history. Per-watch text notes and custom tags are out of MVP scope but likely later (`PRD-0010`).

## Decision
The `library` bounded context models `LibraryEntry` (unique per `(owner_id, movie_id)`, caching current rating, watch count, and first/last `watched_at`) owning `1..N` `WatchEvent` entities (`id`, `watched_at: datetime`, `rating: int` 1..5, `source: manual | prime_import | v1_migration`). Quick-add creates an entry + initial watch (`watched_at` defaults to today); logging a rewatch appends a `WatchEvent` without overwriting earlier watches; editing mutates a specific `WatchEvent`; deleting a `LibraryEntry` cascades its watches. Notes/tags columns and UI are omitted from MVP while preserving `WatchEvent`/`LibraryEntry` as the clean extension seam for `PRD-0010`.

## Consequences
- Preserves full watch history from day one without v1's backfill debt, and supports future notes/tags additively.
