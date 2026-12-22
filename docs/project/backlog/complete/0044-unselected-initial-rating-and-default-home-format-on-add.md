---
id: '0044'
title: "Default new watch logs to unselected star rating and Home viewing format"
status: Complete
prs:
  - "#64"
created: 2026-12-21
persona: Sam
target_bc: web
dependencies:
  - TASK-0029
  - TASK-0031
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0002
  - PRD-0010
governing_stories:
  - US-0045
---

# TASK-0044: Default new watch logs to unselected star rating and Home viewing format

## Summary
Change new watch logging defaults in `InlineAddMoviePanel.tsx` and `LogWatchModal.tsx` so:
1. Initial `rating` starts at `0` (all 5 star radio buttons `aria-checked="false"`) instead of `movie.current_rating ?? 4`, requiring an explicit `1–5 ★` choice before `Save Watch` can submit.
2. `DEFAULT_NEW_WATCH_ENRICHMENT.watchFormat` defaults to `"home"`, and `handleSubmit` always includes `if (enrichment.watchFormat) payload.watch_format = enrichment.watchFormat` even when `"+ Add details"` remains collapsed—while showing `Home` pre-selected (`aria-pressed="true"`) when expanded so the user can switch to `Theater` / `Airplane` or toggle it off (`""`).

## Implementation Notes & Test Pitfalls
- Fix the existing `if (showDetails)` gate in `InlineAddMoviePanel.tsx` `handleSubmit` so default `watch_format: "home"` is not silently dropped when details are collapsed.
- Update `web/src/__tests__/WatchEnrichment.test.tsx` (which previously assumed `rating = 4` without clicking a star and clicked `Home` assuming `watchFormat` started empty `""`) to explicitly pick a star rating and assert `Home` is `aria-pressed="true"` on open.

## Mutation & Property Scope
Frontend Vitest specs (`WatchEnrichment.test.tsx`, `CinemaUiAndOptimistic.test.tsx`) + Playwright E2E + `@axe-core/playwright` checks.

## Definition of Done
1. `LogWatchModal` opens with `rating === 0` (no stars filled) and gates submission until a `1–5` star rating is selected.
2. New watch logs submit `watch_format: "home"` by default even with `"+ Add details"` collapsed, and allow switching to `Theater`, `Airplane`, or clearing it when expanded.
3. All Vitest, Playwright E2E, and `@axe-core/playwright` checks pass cleanly.
