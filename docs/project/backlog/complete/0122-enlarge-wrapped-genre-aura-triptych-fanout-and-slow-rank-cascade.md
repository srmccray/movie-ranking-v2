---
id: '0122'
title: "Enlarge Wrapped Genre Aura poster triptych fanout and slow down genre rank-list cascade"
status: Complete
prs:
  - "#187"
created: 2026-12-24
persona: Quinn
target_bc: web
dependencies:
  - TASK-0059
  - TASK-0107
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0012
governing_stories:
  - US-0122
---

# TASK-0122: Enlarge Wrapped Genre Aura poster triptych fanout and slow down genre rank-list cascade

## Summary
Make the Genre Aura (`slideId === "genres"`) poster triptych larger and more dramatic while slowing the genre rank-list cascade (`<400` lines/file; `<300` lines/CSS; `web/package-lock.json` untouched):

1. **Larger Decoupled Triptych & Wider Fanout Arc (`WrappedChapterPosters.tsx`, `wrapped_chapters.css`, `tokens.css`)**:
   - Switch `WrappedGenreTriptych` to `PosterArtwork size="md"`, decouple `.wrapped-triptych-card` from `.wrapped-mini-stack-item`, and size frames to `124×186px` (`102×153px` on `<=640px`).
   - Add `--fan-start-transform: none;` to `tokens.css` and fan cards outward from a stacked center position into a wider `±15deg` arc (`is-pos-1` elevated center hero).
2. **Staggered Triptych Fan & Slower Genre Rank Cascade (`motion.css`)**:
   - Add `@keyframes wrapped-triptych-fan` (`540ms–580ms` over staggered `140ms / 260ms / 360ms` beats) and slow `.wrapped-story-card[data-slide="genres"] .wrapped-rank-row` to `480ms` duration with `165ms` per-row stagger.

## Generative Property Invariants & Mutation Testing Scope
Vitest component tests (`WrappedView.test.tsx`, `MotionSystem.test.tsx`) and Playwright E2E + `@axe-core/playwright` verify medium poster rendering, fanout tokens, and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. Genre Aura triptych renders larger fanned posters (`±15deg`) from a center stack, and the right-hand genre rank list cascades in slower.
2. All files stay `<400` lines (`<300` lines/CSS), `web/package-lock.json` is untouched, and Vitest, Playwright E2E, and SpecOps invariants pass.
