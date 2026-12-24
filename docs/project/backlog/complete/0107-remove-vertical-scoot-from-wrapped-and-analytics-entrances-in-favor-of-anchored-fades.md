---
id: '0107'
title: "Remove vertical scoot from Wrapped and Analytics entrances in favor of anchored opacity fades"
status: Complete
prs: ["#160"]
created: 2026-12-23
persona: Quinn
target_bc: web
dependencies:
  - TASK-0072
  - TASK-0098
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0012
governing_stories:
  - US-0107
---

# TASK-0107: Remove vertical scoot from Wrapped and Analytics entrances in favor of anchored opacity fades

## Summary
Eliminate the naked vertical scoot where Wrapped posters, stat boxes, and Analytics cards render below their slot and jump upward (`<400` lines/file; `<300` lines/CSS; `web/package-lock.json` untouched):

1. **Zero-Scoot Anchored Opacity Fades (`motion.css`)**:
   - Convert `mr-stage-settle`, `wrapped-reveal`, `wrapped-stagger-rise`, `mr-card-cascade`, and `mr-kpi-glide` to anchored `opacity: 0 -> 1` transitions with zero `translateY` or `translateX` displacement.
   - Update `wrapped-podium-rise` to `opacity: 0 -> 1; transform: scaleY(0.92) -> none` anchored at `bottom center`.
   - Keep chart bloom, triptych fan, and meter sweep data choreography intact.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests and Playwright E2E + `@axe-core/playwright` assertions verify behavioral invariants and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. Wrapped chapters and Analytics cards render immediately at their exact layout coordinates with clean `opacity` fades and zero vertical scooting.
2. Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass with `web/package-lock.json` untouched.
