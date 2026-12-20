---
id: '0003'
title: Viewing Analytics
status: Shaped
created: 2026-12-20
target_persona: Sam
component: analytics
---

# PRD-0003 — Viewing Analytics

## Who this is for

- **Sam**: Activity over time, genre breakdown, stats and rating distribution.

## What the person cannot do today

- Cannot see patterns in what has been watched.

## What good looks like

1. Activity timeline computed from `WatchEvent.watched_at` (capturing rewatches accurately).
2. Rewatch counts alongside unique films watched, genre breakdown, summary stats, and `1–5` rating distribution.
3. Legible, scannable visuals (`PRD-0009`).

## What this does not do

- Recommendations or social comparison.

## Checkable Outcomes

1. Analytics endpoints return correct aggregates (including rewatch counts and `watched_at` timeline buckets) for a seeded library.
2. Empty library returns well-formed zero results.
3. Analytics respond within an agreed latency budget on the full migrated dataset.

## Linked User Stories

- [`US-0005`: Explore my viewing analytics](../../user_stories/accepted/us-0005-explore-my-viewing-analytics.md)

## Implementing Backlog Tasks

- [`TASK-0008`: Viewing analytics & Prime CSV import slice](../../backlog/proposed/0008-analytics-and-prime-csv-import-slice.md)
