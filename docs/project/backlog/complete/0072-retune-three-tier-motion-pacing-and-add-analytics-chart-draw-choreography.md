---
id: '0072'
title: "Re-tune 3-tier motion pacing (340ms full-slide flyouts, 450ms-540ms chart/KPI morphs) and add initial-load Analytics chart-draw & card stagger choreography"
status: Complete
prs: ["#118"]
created: 2026-12-22
persona: Quinn
target_bc: web
dependencies:
  - TASK-0060
  - TASK-0070
  - TASK-0071
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0011
  - PRD-0003
governing_stories:
  - US-0072
---

# TASK-0072: Re-tune 3-tier motion pacing (340ms full-slide flyouts, 450ms-540ms chart/KPI morphs) and add initial-load Analytics chart-draw & card stagger choreography

## Summary
Upgrade the `TASK-0060` motion system from sub-perceptual `160ms–260ms` timings to a deliberate 3-tier cadence with initial-load Analytics chart-draw choreography (`<400` lines/file across TSX/TS/CSS; `0` new npm packages — `web/package-lock.json` untouched):

1. **Three-Tier Timing & Easing Tokens (`tokens.css`, `motion.css`, `useAnimatedNumbers.ts`)**:
   - Update motion tokens (`--duration-micro: 150ms`, `--duration-ui: 320ms`, `--duration-chart: 540ms`, plus any declared easing tokens such as `--ease-spring` / `--ease-chart` in `:root`).
   - Slide `.drawer-panel` full-width (`translateX(100%) -> 0` over `340ms` desktop, bottom-sheet slide on mobile `<= 640px`), deepen in-drawer push/pop (`28px` / `280ms`), smooth `0fr -> 1fr` accordions (`260ms`), and widen `.view-stage` / `.library-feed-stage` settle (`translateY(14px) -> 0` over `320ms`).
   - Slow interactive rAF morphs to **`450ms` for Analytics Hero KPIs** (safely settling under `findByText`'s `1000ms` budget) and **`540ms` for `GenreRadarChart` polygon/vertices, Rating Bell Curve paths, and `.bar-fill` / `.bell-fill` / `.pace-fill` CSS transitions**.
2. **Initial-Load Analytics Reveal & Chart-Draw Choreography (`AnalyticsView.tsx`, `GenreRadarChart.tsx`, `AnalyticsRhythmAndBellCurve.tsx`, `ActivityHeatmap.tsx`, `motion.css`)**:
   - Trigger reveal animations when dashboard data mounts (never on the loading spinner) while keeping foreground text at `opacity: 1` for `@axe-core/playwright` WCAG AA safety:
     - `35ms` staggered cascade across Hero KPI cards and Bento cards.
     - Center-origin spiderweb radar bloom (`scale(0.22) -> 1`, `580ms`).
     - Vertical rise on Bell Curve & 12-Month Pace bars (`scaleY(0) -> 1`, `560ms`) + `680ms` SVG `stroke-dashoffset` draw on `.bell-curve-line` / `.bell-curve-halo`.
     - Staggered left-to-right `scaleX(0) -> 1` sweep (`560ms`) on horizontal bar cards and subtle week-column ripple on `ActivityHeatmap`.
3. **Verification Scope**:
   - Update `MotionSystem.test.tsx` to cover `450ms`/`540ms` rAF convergence and reduced-motion snap, and run full Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit, component, and Playwright E2E/@axe-core/playwright assertions verify behavioral invariants and WCAG 2.1 AA compliance (zero backend domain changes required).

## Definition of Done
1. Page/view switches, full-width flyout drawers, interactive scope/metric morphs, and initial Analytics card & chart draws feel clearly perceptible at `60fps` while keeping text at `opacity: 1` and honoring `prefers-reduced-motion: reduce`.
2. All files stay `<400` lines, `web/package-lock.json` remains untouched, and Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass cleanly.
