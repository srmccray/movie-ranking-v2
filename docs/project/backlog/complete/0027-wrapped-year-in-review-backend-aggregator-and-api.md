---
id: '0027'
title: "Wrapped year-in-review backend aggregator & API"
status: Complete
prs:
  - "#37"
created: 2026-12-21
persona: Sam
target_bc: analytics
dependencies:
  - TASK-0025
governing_adrs:
  - ADR-0013
  - ADR-0026
governing_prds:
  - PRD-0012
governing_stories:
  - US-0032
---

# TASK-0027: Wrapped year-in-review backend aggregator & API

## Summary
Implement pure domain Wrapped aggregator (`src/analytics/wrapped.py`) and dedicated `src/analytics/wrapped_router.py` (keeping `src/analytics/router.py` under `<300` lines) exposing `GET /api/v1/analytics/wrapped` (defaulting to the latest calendar year with logged watches, supporting `?year=YYYY` and `?scope=all`, and returning `available_years`), computed strictly from Postgres `watch_events`, `library_entries`, and cached `movies` (`0` outbound TMDB calls). Compute Opening Reel (watches, unique films, rewatches, hours, peak month, longest streak), Genre Aura & deterministic Cinephile Archetype, Top Directors & Top Cast, Era Span + Blockbuster vs. Hidden Gem + Watch Format split, 5-Star / `♥` Podium, and adaptive `slides_available` metadata so sparse years (`1–3` watches) omit empty superlatives. Regenerate OpenAPI TypeScript types (`web/src/api/schema.generated.ts` + `client.ts`).

## Mutation & Property Scope
`src/analytics/wrapped.py` with Hypothesis `@given(...)` property tests (conservation of totals, non-negative hours, deterministic archetype selection, sparse-year resilience) and `>=80%` `mutmut` kill score, plus `pytest-bdd` frontdoor tests.

## Definition of Done
1. `GET /api/v1/analytics/wrapped` defaults to the latest active year, supports `?year=` and `?scope=all`, and returns `available_years` with `0` outbound TMDB calls.
2. `src/analytics/wrapped.py` passes Hypothesis property tests and achieves `>=80%` mutant kill score under `mutmut`.
3. OpenAPI schema and TypeScript client (`web/src/api/client.ts`) are regenerated and pass `pytest-bdd` frontdoor tests.
