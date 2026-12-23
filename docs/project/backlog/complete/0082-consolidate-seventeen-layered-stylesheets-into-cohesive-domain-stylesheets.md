---
id: '0082'
title: "Consolidate 17 layered Milestone 8-13 stylesheets into 12 single-owner domain stylesheets (<300 lines each)"
status: Complete
prs: ["#131"]
created: 2026-12-22
persona: Quinn
target_bc: web
dependencies:
  - TASK-0081
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0009
governing_stories:
  - US-0082
---

# TASK-0082: Consolidate 17 layered Milestone 8-13 stylesheets into 12 single-owner domain stylesheets (<300 lines each)

## Summary
1. **Core, Drawer, Modal & Analytics Consolidation**: Merge scattered `.btn`/`.poster-frame`/`.watch-format-*` patches into `app.css`; consolidate Filter Bar/Flyout + `TokenPillInput` into `drawer.css`; scope `modals.css` to `InlineAddMoviePanel` + `LogWatchModal`; consolidate Analytics (`analytics.css`, `analytics_bento.css` [362L], `analytics_columns.css`, stranded heatmap/bar rules) into `analytics.css` + `analytics_cards.css` (fixing self-overwriting `.pace-track` `92px`/`76px` and split `.bell-counts-row`).
2. **Wrapped Consolidation**: Merge the 5 Wrapped files (952L) into `wrapped.css` + `wrapped_chapters.css` + `wrapped_motion.css`, resolving the `.wrapped-triptych-card` resting vs keyframe transform conflict, unifying all 10 `[data-slide]` atmospheres, and deduplicating dark frosted-glass and translucent glass card recipes.
3. **Single Reduced-Motion Policy**: Keep one authoritative `@media (prefers-reduced-motion: reduce)` policy in `motion.css`.

## Definition of Done
1. Every stylesheet in `web/src/styles/` is strictly `<300` lines, `ci_invariants.py`, `vite build`, Vitest, and Playwright E2E/@axe-core pass with zero regressions.
