---
id: '0080'
title: "Generalize Analytics & Wrapped UI primitives (<AnalyticsBarRow>, <PosterCalloutButton>, <WrappedMovieSpotlight>) and deduplicate SVG/rAF math"
status: Complete
prs: ["#128"]
created: 2026-12-22
persona: Quinn
target_bc: web
dependencies:
  - TASK-0078
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0012
governing_stories:
  - US-0080
---

# TASK-0080: Generalize Analytics & Wrapped UI primitives (<AnalyticsBarRow>, <PosterCalloutButton>, <WrappedMovieSpotlight>) and deduplicate SVG/rAF math

## Summary
1. **Shared Analytics Primitives**: Extract `<AnalyticsBarRow>` (unifying 7 horizontal bar sections) and `<PosterCalloutButton>` (unifying 10 `.deep-dive-poster-btn` sections), shrinking `AnalyticsDeepDiveCards.tsx` (303L -> ~160L) and removing dead `section="all"` and `stacked=false` branches.
2. **Single-Source SVG, Genre & rAF Math**: Deduplicate the cubic Bezier loop in `AnalyticsRhythmAndBellCurve.tsx`, share radar math + TMDB genre table between `utils/genreRadar.ts`, `GenreRadarChart.tsx`, and library filters, and unify shared rAF loop logic in `useAnimatedNumbers.ts`.
3. **Shared Wrapped Primitives & `<WrappedDeckControls>`**: Extract `<WrappedMovieSpotlight>`, podium 2nd-1st-3rd ordering, `hits`/`duds` count-tier sizing, `formatWrappedPeriodLabel`, and `<WrappedDeckControls>` across `YearInReviewView.tsx` (295L -> ~200L), `WrappedStageVisuals.tsx`, `WrappedExtraChapters.tsx`, and `wrappedCanvas.ts`.

## Definition of Done
1. Zero duplicated Analytics bar/poster card blocks or Wrapped spotlight/SVG loops; Vitest & Playwright E2E pass cleanly.
