---
id: '0068'
title: "Overhaul Wrapped 10-slide stage proportions, viewport-fit centering, hybrid showcase layouts, enlarged poster/typography scale, and chapter atmospheres"
status: Complete
prs:
  - "#109"
created: 2026-12-22
persona: Quinn
target_bc: web
dependencies:
  - TASK-0062
  - TASK-0067
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0012
governing_stories:
  - US-0068
---

# TASK-0068: Overhaul Wrapped 10-slide stage proportions, viewport-fit centering, hybrid showcase layouts, enlarged poster/typography scale, and chapter atmospheres

## Summary
Apply Option A (Hybrid Editorial Stage) across all 10 Wrapped chapters (`<400` lines/file across TSX/CSS; `0` new npm packages — `web/package-lock.json` untouched):

1. **Single-Screen Viewport-Locked Stage & Vertical Centering (`wrapped.css`)**:
   - Size `.wrapped-story-card` cleanly (`clamp(520px, calc(100dvh - 160px), 840px)`) with `.wrapped-stage-inner { max-width: 1140px }` and `.wrapped-slide-body { justify-content: center }` so top progress bars, centered chapter visuals, and bottom navigation controls fit above the fold without lower dead space.
   - Scale editorial hero typography (`clamp(2.4rem, 4.4vw, 3.5rem)` on chapter headers; `clamp(3rem, 6vw, 4.5rem)` on Opening) and `1.1rem–1.22rem` lead copy.
2. **Fix Chapter Radial Atmospheres (`wrapped_chapters.css`)**:
   - Fix selector mismatch (`.wrapped-stage[data-slide="..."]` -> `.wrapped-story-card[data-slide="..."]`) so `rhythm`, `hits`, `duds`, `hot_takes`, and `crew` display their distinct radial color washes.
3. **Hybrid Centered Showcase Layouts (`WrappedExtraChapters.tsx`, `wrapped_chapters.css`)**:
   - Render `hits`, `duds`, and `hot_takes` in a centered cinema showcase composition:
     - `hits` & `duds`: count-adaptive poster sizing (`168×252px` for `1–2` films, `140×210px` for `3–4`, `118×177px` for `5–6`) with full 2-line captions (removing `84px` single-line clipping).
     - `hot_takes`: centered side-by-side Versus cards (`Biggest Champion` vs `Toughest Hot Take`) with `124×186px` posters and bold calibration delta badges.
4. **Proportional Scale-Up Across 2-Column Chapters (`WrappedSlideCard.tsx`, `WrappedChapterPosters.tsx`, `WrappedStageVisuals.tsx`, `wrapped_posters.css`, `wrapped_stage.css`)**:
   - Enlarge Genre Aura radar SVG (`220px`), fanned `#1` genre triptych (`104×156px`), genre row thumbnails (`52×78px`), 7-day Rhythm chart (`168px` height), and Opening/Rhythm/Credits/Crew/Eras posters (`88×132px`–`108×162px`).
5. **Verification Scope**:
   - Update/add Vitest + Playwright desktop/mobile layout & `@axe-core/playwright` checks verifying single-screen fit, hybrid showcase rendering, active chapter atmospheres, and `<400`-line file limits.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit, component, and Playwright E2E/@axe-core/playwright assertions verify behavioral invariants and WCAG 2.1 AA compliance (zero backend domain changes required).

## Definition of Done
1. All 10 Wrapped chapters fit cleanly in the viewport with centered composition, enlarged posters/charts/typography, centered Hits/Duds/Hot Takes showcases, and active radial atmospheres.
2. All files stay `<400` lines, `web/package-lock.json` remains untouched, and Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass cleanly.
