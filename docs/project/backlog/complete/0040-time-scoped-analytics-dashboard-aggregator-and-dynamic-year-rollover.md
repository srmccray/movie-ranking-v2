---
id: '0040'
title: "Time-scoped analytics dashboard backend aggregator and dynamic year rollover"
status: Complete
prs:
  - "#67"
created: 2026-12-21
persona: Sam
target_bc: analytics
dependencies:
  - TASK-0008
  - TASK-0025
  - TASK-0029
governing_adrs:
  - ADR-0007
  - ADR-0025
  - ADR-0026
governing_prds:
  - PRD-0003
governing_stories:
  - US-0043
---

# TASK-0040: Time-scoped analytics dashboard backend aggregator and dynamic year rollover

## Summary
Add pure domain models and aggregators (`src/analytics/dashboard_models.py`, `src/analytics/dashboard.py`, keeping every file `<400` lines) plus `GET /api/v1/analytics/dashboard?scope=all|rolling_12m|year&year=<YYYY>` to compute all `M1`–`M7` viewing analytics in a single database query from cached Postgres columns (`movies`, `library_entries`, `watch_events`) with zero live TMDB calls, while keeping existing `/stats`, `/activity`, `/genres`, and `/ratings` endpoints backward-compatible.

## Scope & Dynamic Year Rollover
1. **`M1` Time-Scope & 2027+ Rollover**:
   - Derive `available_years` dynamically at runtime from `{reference_date.year} | {s.watched_date.year}` sorted descending.
   - Remove the hardcoded `default_year: int = 2026` fallback literal in `src/analytics/wrapped.py` (`reference_year` injected from runtime `datetime.now(UTC).year`).
2. **`M2` 6-KPI Hero Summary**: `total_watches`, `unique_movies`, `total_hours`, `average_runtime_minutes`, `average_rating`, `rating_mode`, `total_rewatches`, `rewatch_rate`, `current_streak_days`, `longest_streak_days`, `favorites_count`, `most_rewatched_movie`.
3. **`M3` Dynamic Release Decades**: `(movie.year // 10) * 10` volume, average rating, and Golden Decade highlight.
4. **`M4` Critic Calibration**: User rating vs. `vote_average / 2` mean delta plus poster-backed Biggest Underrated Gem and Biggest Hot Take.
5. **`M5` Viewing Rhythm**: Scoped heatmap bounds (`[Jan 1 YYYY .. Dec 31 YYYY]` for `scope=year`, rolling 12m otherwise), 12-month viewing pace series, and `Mon–Sun` weekday cadence.
6. **`M6` Poster-Anchored Leaders**: Top Directors, Most-Watched Cast, and Most-Rewatched Films with anchor `movie_id` and cached `poster_url`.
7. **`M7` Venue, Runtime, Language & Tags**: `theater | home | airplane` format volume + avg `★`, runtime buckets (`<90m`, `90–119m`, `120–149m`, `150m+`), `original_language` breakdown, and top tags.
8. Regenerate `web/openapi.json` and `web/src/api/schema.generated.ts`.

## Mutation & Property Scope
Hypothesis `@given(...)` property tests (including randomized future year rollovers `2027..2040`), backend API tests, and `>=80%` `mutmut` kill score on `src/analytics/dashboard.py`.

## Definition of Done
1. `GET /api/v1/analytics/dashboard` returns deterministic `M1`–`M7` aggregates in one DB query with zero hardcoded calendar year literals.
2. Hypothesis `@given` rollover tests (`2027..2040`), `pytest`, `mutmut` (`>=80%`), and `spec-ops health` (`<400` lines/file) pass cleanly.
