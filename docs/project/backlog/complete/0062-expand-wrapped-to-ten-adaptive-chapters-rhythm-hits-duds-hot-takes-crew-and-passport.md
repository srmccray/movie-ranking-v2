---
id: '0062'
title: "Expand Wrapped to a 10-slide adaptive story deck adding Viewing Rhythm, 5-Star Hits, 1-Star Duds (with 2-star/One-and-Done fallback), Critic Hot Takes, Movie Crew & Tags, and World Passport"
status: Complete
completed: 2026-12-22
prs:
  - "#93"
created: 2026-12-22
persona: Sam
target_bc: analytics
dependencies:
  - TASK-0049
  - TASK-0059
governing_adrs:
  - ADR-0007
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0012
governing_stories:
  - US-0062
---

# TASK-0062: Expand Wrapped to a 10-slide adaptive story deck adding Viewing Rhythm, 5-Star Hits, 1-Star Duds (with 2-star/One-and-Done fallback), Critic Hot Takes, Movie Crew & Tags, and World Passport

## Summary
Expand Wrapped from 5 to an adaptive 10-chapter story deck powered strictly by cached database metadata (`<400` lines/file across Python, TSX, and CSS; `0` DB migrations; `0` live TMDB API calls; `0` new npm/Python packages):

1. **Pure Domain Chapter Aggregators & DTO Modularization (`src/analytics/wrapped_chapters.py`, `src/analytics/wrapped_models.py`, `src/analytics/wrapped.py`, `src/analytics/wrapped_dtos.py`, `src/analytics/wrapped_router.py`, `web/src/api/client.ts`)**:
   - Extend `WrappedWatchSample` and `_load_wrapped_samples` in `src/analytics/wrapped_router.py` to project existing persisted columns `MovieModel.vote_average`, `MovieModel.original_language`, `WatchEventModel.would_not_rewatch`, `WatchEventModel.watched_with`, and `LibraryEntryModel.tags`.
   - Keep `wrapped.py`, `wrapped_models.py`, and `wrapped_router.py` `<400` lines by placing pure chapter aggregators & dataclasses in `src/analytics/wrapped_chapters.py` and Pydantic response DTOs + mapping in `src/analytics/wrapped_dtos.py`:
     - `RhythmChapter` (`signature_weekday`, `weekday_counts`, `marathon_day` with date/count/minutes/posters, `longest_movie` & `shortest_movie` poster highlights; eligible when `>= 2` watches).
     - `HitsChapter` (`five_star_count`, `hit_rate_pct`, `movies` up to 6 distinct `5 ★` poster items; eligible when `>= 1` `5 ★` watch).
     - `DudsChapter` (`mode: Literal["one_star", "tough_watches"]`, `title`, `count`, `wasted_hours`, `one_and_done_count`, `movies` up to 6 distinct poster items: strict `rating == 1` when present, else `rating == 2 or would_not_rewatch`, else `None`).
     - `HotTakesChapter` (`persona_title`, `mean_delta`, `compared_count`, `underrated_gem`, `hot_take` poster highlights; eligible when at least one film has `vote_average > 0` and `|rating - vote_average/2| >= 0.5`).
     - `CrewChapter` (`top_companion` with count/avg_rating/sample_posters, `companions`, `solo_pct`, `crew_pct`, `top_tags`; eligible when `companions` or `top_tags` is non-empty).
     - `WorldPassport` (`language_count`, `non_english_pct`, `top_languages` integrated into `eras`).
   - Emit `slides_available` in deterministic sequence: `["opening", "rhythm", "genres", "hits", "duds", "hot_takes", "credits", "crew", "eras", "podium"]` filtered by each chapter's eligibility predicate.
2. **10-Chapter Stage Visuals & Distinct Color Atmospheres (`WrappedSlideCard.tsx`, `WrappedExtraChapters.tsx`, `WrappedStageVisuals.tsx`, `web/src/styles/wrapped_chapters.css`, `web/src/main.tsx`)**:
   - Keep `WrappedSlideCard.tsx` and `wrapped.css` `<400` lines by rendering the 5 new non-interactive poster-backed chapters in `web/src/components/WrappedExtraChapters.tsx` and their per-slide `data-slide="rhythm|hits|duds|hot_takes|crew"` radial gradient atmospheres & card grids in `web/src/styles/wrapped_chapters.css` (using only defined CSS custom properties).
   - Extend `resolveSlidePoster` in `WrappedStageVisuals.tsx` so each new chapter projects a matching blurred TMDB poster wash.
   - Refresh `web/src/utils/wrappedCanvas.ts` (`720×1280` taint-safe PNG Summary Card export) to highlight expanded 10-chapter stats (`5 ★` Hit Rate / count, `#1 Movie Buddy` when present, Critic Persona / World Passport accents, and cleaner stepped podium framing while preserving automatic CORS taint-safe typographic fallback), and update `docs/reference/api-endpoints.md` for the expanded `/api/v1/analytics/wrapped` schema.
3. **Verification, Property Testing & Mutation Scope**:
   - Add Hypothesis `@given(...)` property tests (`tests/test_wrapped_chapters_properties.py`) verifying `slides_available` subsequence ordering, `DudsChapter` strict `1 ★` priority -> `2 ★`/`would_not_rewatch` fallback -> `None` omission, `solo_pct + crew_pct == 100%` conservation, and `HotTakesChapter` delta signs; register `src/analytics/wrapped_chapters.py` in `pyproject.toml` `[tool.mutmut]` (`>=80%` kill score).
   - Update/add FastAPI `GET /api/v1/analytics/wrapped` integration tests, Vitest `WrappedView.test.tsx`, and Playwright E2E + `@axe-core/playwright` assertions across the expanded multi-chapter deck.

## Generative Property Invariants & Mutation Testing Scope
- **Hypothesis Properties (`tests/test_wrapped_chapters_properties.py`)**: Deterministic `slides_available` subsequence ordering, `DudsChapter` `1 ★` -> `2 ★`/`would_not_rewatch` fallback -> `None` invariant, `solo_pct + crew_pct == 100%` conservation, and `HotTakesChapter` delta signs.
- **Mutation Scope**: `src/analytics/wrapped_chapters.py` (`>=80%` kill score under `mutmut`).

## Definition of Done
1. Wrapped adaptively renders up to 10 ordered chapters (`opening`, `rhythm`, `genres`, `hits`, `duds`, `hot_takes`, `credits`, `crew`, `eras` + World Passport, `podium`) with zero empty `"N/A"` chapters, zero live TMDB calls, and an updated 10-chapter PNG Summary Card export.
2. All files stay `<400` lines and pass `pytest`, Hypothesis properties, `mutmut` (`>=80%`), Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants cleanly.
