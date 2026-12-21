---
id: '0023'
title: "Watched-library search, smart filters & random rewatch picker"
status: Complete
prs:
  - "#33"
created: 2026-12-21
persona: Sam
target_bc: library
dependencies:
  - TASK-0021
governing_adrs:
  - ADR-0013
  - ADR-0017
  - ADR-0025
governing_prds:
  - PRD-0002
governing_stories:
  - US-0028
---

# TASK-0023: Watched-library search, smart filters & random rewatch picker

## Summary
Extend `GET /api/v1/library/watches` with owner-scoped query parameters `q` (case-insensitive match across movie `title`, `director`, and `top_cast`), `rating` / `min_rating`, `genre_id`, and `rewatches_only`, add `GET /api/v1/library/rewatch-pick` returning a random high-rated (`4–5 ★`) movie from the owner's library, and wire a compact search + filter bar and `"Pick a Rewatch"` action into `web/src/components/LibraryView.tsx`.

## Mutation & Property Scope
Backend `pytest` + `pytest-bdd` frontdoor tests for query filtering & owner isolation, plus Vitest and Playwright E2E tests.

## Definition of Done
1. `GET /api/v1/library/watches` filters accurately by `q`, `rating`, `genre_id`, and `rewatches_only` for the authenticated `sub`.
2. `GET /api/v1/library/rewatch-pick` returns a qualifying 4–5★ watched film (or `404` / empty state when none qualify).
3. `LibraryView` integrates instant debounced search, quick filter pills, and `"Pick a Rewatch"` cleanly with infinite scroll.
