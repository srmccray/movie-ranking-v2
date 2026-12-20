---
id: '0010'
title: Watch Notes and Custom Tags
status: Idea
created: 2026-12-20
target_persona: Sam
component: library
---

# PRD-0010 — Watch Notes and Custom Tags

## Who this is for

- **Sam**: Optional per-watch text notes and custom movie tags/collections extending `WatchEvent` and `LibraryEntry` (`ADR-0025`).

## What the person cannot do today

- After MVP launch, Sam cannot record brief personal reflections on a specific viewing (e.g., cinema vs. home, who they watched with) or organize movies into custom tags/collections without cluttering the 10-second quick-add flow.

## What good looks like

1. **Optional Per-Watch Notes**: Each `WatchEvent` can optionally store a short plain-text/markdown note without changing the fast default quick-add path.
2. **Custom Tags / Collections**: `LibraryEntry` supports user-defined tags (e.g., `october-horror`, `rewatch-classic`) with instant filtering in the library view.
3. **Zero Friction When Unused**: Leaving notes and tags blank adds zero extra taps or required fields to quick-add.

## What this does not do

- Public reviews, social sharing, or comments.
- Replacing or altering the `1–5` numeric rating scale.
- Included in MVP (explicitly deferred post-MVP via `ADR-0025`).

## Checkable Outcomes

1. Submitting a watch via the public API without a note or tag succeeds with the exact same payload shape as MVP quick-add.
2. Attaching a note to a specific watch via `PATCH /api/v1/watches/{id}` persists and returns that note without altering other watches of the same movie.
3. Filtering `GET /api/v1/library?tag=<slug>` returns only entries tagged with `<slug>` for the authenticated `sub`.

## Linked User Stories

<!-- Added when shaped and decomposed -->

## Implementing Backlog Tasks

<!-- Added when shaped and decomposed -->
