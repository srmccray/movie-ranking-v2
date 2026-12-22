---
id: '0035'
title: "Wrapped kinetic story-stage visual & share-card overhaul"
status: Proposed
created: 2026-12-21
persona: Quinn
target_bc: web
dependencies:
  - TASK-0028
  - TASK-0034
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0012
governing_stories:
  - US-0038
---

# TASK-0035: Wrapped kinetic story-stage visual & share-card overhaul

## Summary
Implement the visual design direction chosen in `TASK-0034` (`docs/explanation/wrapped-visual-design-options.md`) across `YearInReviewView.tsx`, `WrappedSlideCard.tsx`, `wrapped.css`, and `wrappedCanvas.ts`—transforming Wrapped from flat list cards into an expressive, per-slide themed `9:16` story stage with embedded SVG Genre Aura visuals, poster podium collage, kinetic reveal typography (`prefers-reduced-motion` compliant), tap-zone/swipe navigation, and an upgraded matching `<canvas>` PNG summary card (`0` new npm dependencies, `<400` lines per file).

## Mutation & Property Scope
Frontend Vitest specs (`web/src/__tests__/WrappedView.test.tsx`) plus Playwright E2E + `@axe-core/playwright` WCAG 2.1 AA contrast & reduced-motion checks.

## Definition of Done
1. Wrapped implements the approved `TASK-0034` visual direction with distinct per-slide aesthetics, embedded data graphics, and matching `<canvas>` PNG export.
2. All source files stay under 400 lines, zero npm dependencies are added, `prefers-reduced-motion` disables transitions cleanly, and `@axe-core/playwright` reports 0 serious or critical WCAG 2.1 AA violations.
