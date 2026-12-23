---
id: '0059'
title: "Add poster storytelling across Wrapped Slides 1–4 (First/Latest bookends & mosaic, genre poster fan & row thumbnails, director/cast filmography posters, and Era/Superlative poster cards)"
status: Complete
completed: 2026-12-22
prs:
  - "#91"
created: 2026-12-22
persona: Quinn
target_bc: analytics
dependencies:
  - TASK-0049
  - TASK-0058
governing_adrs:
  - ADR-0007
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0012
governing_stories:
  - US-0059
---

# TASK-0059: Add poster storytelling across Wrapped Slides 1–4 (First/Latest bookends & mosaic, genre poster fan & row thumbnails, director/cast filmography posters, and Era/Superlative poster cards)

## Summary
Upgrade Wrapped Slides 1–4 from text-heavy stat boxes to poster-driven visual chapters using cached database metadata (`<400` lines/file across Python, TSX, and CSS; `0` live TMDB API calls; `0` new npm/Python packages):

1. **Pure Domain Poster Selection & Wrapped Payload Enrichment (`src/analytics/wrapped_posters.py`, `src/analytics/wrapped_models.py`, `src/analytics/wrapped.py`, `src/analytics/wrapped_dtos.py`, `src/analytics/wrapped_router.py`, `web/src/api/client.ts`)**:
   - Extract Pydantic Wrapped DTOs + mapper into `src/analytics/wrapped_dtos.py` so `wrapped_router.py` stays well under `<400` lines ahead of `TASK-0062`, extract deterministic poster-curation helpers into `<400`-line `src/analytics/wrapped_posters.py`, and update `docs/reference/api-endpoints.md`:
     - `WatchBookend` (`first_watch` & `latest_watch`: `movie_id`, `title`, `year`, `poster_url`, `watched_date` ISO `YYYY-MM-DD`, `rating`) + `opening_posters` (up to 8 distinct movies ranked by favorite/rating/recency).
     - `top_genre_posters` (up to 3 distinct top-rated movies in the `#1` genre) + `representative_title` & `representative_poster_url` per ranked genre item using greedy cross-row movie deduplication (falling back cleanly only when every film in a genre was already claimed).
     - `sample_movies` (up to 3 distinct top-rated watched movies `{ movie_id, title, poster_url }`) on `PersonStat` / `PersonStatDTO` for `top_directors` (1–3 fanned posters) and `top_cast` (highest-rated watched film poster thumbnail).
     - Extend `EraSpan` / `EraSpanDTO` with `oldest_poster_url: str | None` and `newest_poster_url: str | None`.
2. **Poster-Driven Chapter Layouts for Slides 1–4 (`WrappedSlideCard.tsx`, `WrappedChapterPosters.tsx`, `WrappedStageVisuals.tsx`, `web/src/styles/wrapped_posters.css`, `web/src/main.tsx`)**:
   - Keep `wrapped.css`, `wrapped_stage.css`, and `WrappedStageVisuals.tsx` `<400` lines by isolating new poster gallery components into `WrappedChapterPosters.tsx` and styles into `wrapped_posters.css` (using only defined theme/Wrapped CSS custom properties):
     - **Slide 1 (`opening`)**: **First Watch ↔ Latest Watch** `2:3` bookend poster pair (collapsing cleanly to a single spotlight when `total_watches === 1`) + horizontal **Period Poster Mosaic Strip** (up to 6–8 posters).
     - **Slide 2 (`genres`)**: **Fanned 3-poster signature triptych** for the `#1` genre + **mini `2:3` `PosterArtwork` thumbnail & `"Led by <Film>"`** subtitle on `#1`–`#6` genre rows.
     - **Slide 3 (`credits`)**: **Overlapping 1–3 mini-poster stacks** on Top Director rows + **poster-backed cast cards** pairing each Most Watched Cast actor with their representative film poster.
     - **Slide 4 (`eras`)**: **Oldest ↔ Newest dual-poster timeline card** in the left column + **poster spotlight cards** (`PosterArtwork`, title/year, metric badge) for `Biggest Blockbuster` and `Hidden Gem` above `Viewing Venues`.
   - Render all Wrapped chapter posters as purely visual non-interactive `PosterArtwork` elements (never opening `MovieDetailDrawer` on click).
3. **Verification, Property Testing & Mutation Scope**:
   - Add Hypothesis `@given(...)` property tests (`tests/test_wrapped_posters_properties.py`) verifying deterministic bookend ordering (`first_watch.watched_date <= latest_watch.watched_date`), greedy cross-genre representative deduplication, `<= 3` director/cast filmography posters, and sparse `0`/`1`/`2`-watch resilience; register `src/analytics/wrapped_posters.py` in `pyproject.toml` `[tool.mutmut]` (`>=80%` kill score).
   - Update/add FastAPI `GET /api/v1/analytics/wrapped` contract tests, Vitest `WrappedView.test.tsx`, and Playwright E2E + `@axe-core/playwright` assertions across Slides 1–5 (desktop, mobile `390×844`, `prefers-reduced-motion`).

## Generative Property Invariants & Mutation Testing Scope
- **Hypothesis Properties (`tests/test_wrapped_posters_properties.py`)**: Deterministic `first_watch` / `latest_watch` date ordering, bounded distinct `opening_posters` (`<= 8`), greedy cross-genre representative deduplication, bounded `sample_movies` (`<= 3`), and sparse `0`/`1`/`2`-watch invariants.
- **Mutation Scope**: `src/analytics/wrapped_posters.py` (`>=80%` kill score under `mutmut`).

## Definition of Done
1. Wrapped Slides 1–4 render First/Latest bookends & period mosaic, `#1` genre triptych + deduplicated genre row thumbnails, director poster stacks + poster-backed cast cards, and Oldest/Newest + Blockbuster/Hidden Gem poster spotlight cards with zero live TMDB calls and non-interactive posters.
2. All source/test/CSS files stay `<400` lines and pass `pytest`, Hypothesis properties, `mutmut` (`>=80%`), Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants cleanly.
