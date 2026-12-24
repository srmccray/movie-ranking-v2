---
id: '0106'
title: "Fix GenreRadarChart label active transform jump and scope global button press scaling"
status: Complete
prs: ["#157"]
created: 2026-12-23
persona: Sam
target_bc: web
dependencies:
  - TASK-0100
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0003
governing_stories:
  - US-0106
---

# TASK-0106: Fix GenreRadarChart label active transform jump and scope global button press scaling

## Summary
Prevent `GenreRadarChart` genre label buttons from jumping down-right on press and cancelling drilldown clicks (`<400` lines/file; `<300` lines/CSS; `web/package-lock.json` untouched):

1. **Preserve Centering Transform & Scope Active Press Scaling (`motion.css`, `analytics.css`, `GenreRadarChart.tsx`)**:
   - Scope `motion.css` press scaling from bare `button:not(:disabled):active` to explicit UI button classes (`.btn`, `.star-btn`, `.bottom-nav-btn`, `.account-pill`, `.top-nav-pill`) so positioned chart/overlay buttons never lose their `translate` transforms.
   - Add `.genre-radar-label.is-interactive:not(:disabled):active { transform: translate(-50%, -50%) scale(0.96); }`, increase interactive label padding, and add a transparent `r={12}` hit-target `<circle>` around clickable radar vertices.
2. **Real Pointer Click E2E Coverage (`web/e2e/app.spec.ts`)**:
   - Assert a real Playwright pointer click on `.genre-radar-labels .genre-radar-label.is-interactive` opens the genre drilldown dialog cleanly.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests and Playwright E2E assertions verify radar label click behavior; zero backend domain modules mutated.

## Definition of Done
1. Clicking any interactive genre label or vertex point on `GenreRadarChart` opens `AnalyticsDrilldownDrawer` with zero coordinate jump.
2. Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass with `web/package-lock.json` untouched.
