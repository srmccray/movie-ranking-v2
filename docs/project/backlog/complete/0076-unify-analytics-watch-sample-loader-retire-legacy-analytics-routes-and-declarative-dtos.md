---
id: '0076'
title: "Unify Analytics watch-sample projection, single SQL loader, shared calculators, declarative DTOs, and retire legacy analytics routes"
status: Complete
prs: ["#125"]
created: 2026-12-22
persona: Sam
target_bc: analytics
dependencies:
  - TASK-0075
governing_adrs:
  - ADR-0002
  - ADR-0007
  - ADR-0026
governing_prds:
  - PRD-0003
governing_stories:
  - US-0076
---

# TASK-0076: Unify Analytics watch-sample projection, single SQL loader, shared calculators, declarative DTOs, and retire legacy analytics routes

## Summary
1. **Single Projection, Single SQL Loader & Retire Legacy Routes**: Consolidate `WatchAnalyticsSample`, `DashboardWatchSample`, and `WrappedWatchSample` + 3 duplicate loaders into one canonical `AnalyticsWatchSample` and repository loader; retire `GET /api/v1/analytics/{stats,activity,genres,ratings}` (`src/analytics/router.py`), updating `viewing_analytics.feature`, `test_bdd_analytics.py`, `web/src/api/client.ts`, `AuthRefreshMutex.test.tsx`, `web/openapi.json`, and `schema.generated.ts`.
2. **Unified Pure Calculators & Scope**: Align `resolve_time_scope` (adding optional `today` to `/wrapped`), Summary KPIs, Director/Cast leaders, Companion stats, movie-deduplicated Tag counts, Critic Calibration deltas, and public `RUNTIME_BUCKETS`/`movie_decade` (`analytics/dimensions.py`), removing `_filter_scope` / `_longest_streak`.
3. **Declarative DTOs & `<400`-Line Split**: Extract chapter models from `wrapped_chapters.py` (365L -> ~235L), trim `wrapped.py` (348L -> ~215L), and replace ~295 lines of manual DTO copying in `dashboard_dtos.py` / `wrapped_dtos.py` (333L -> ~140L) with `ConfigDict(from_attributes=True)`.

## Generative Property Invariants & Mutation Testing Scope
- Hypothesis `@given(...)` invariants across canonical `AnalyticsWatchSample`, `analytics.dimensions` (`resolve_time_scope`, `RUNTIME_BUCKETS`, `movie_decade`, people/companion/tag/TMDB-delta aggregators), `dashboard.py`, `wrapped.py`, `wrapped_chapters.py`, and `drilldown.py` (`>= 80%` `mutmut` kill score).
- Declarative `ConfigDict(from_attributes=True)` DTO round-trips and BDD analytics frontdoor coverage via `/api/v1/analytics/dashboard`.

## Definition of Done
1. One projection/loader serves all Analytics endpoints, legacy analytics routes are retired, all pure/BDD/property/frontend tests pass, and every file stays `<300` lines.
