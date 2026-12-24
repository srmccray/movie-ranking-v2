---
id: '0108'
title: "Add slow GPU-composited ambient motion across Genre Aura, Velvet Cinema, Latest Watch, and Poster Mosaic"
status: Complete
prs: ["#160"]
created: 2026-12-23
persona: Quinn
target_bc: web
dependencies:
  - TASK-0064
  - TASK-0069
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0009
governing_stories:
  - US-0108
---

# TASK-0108: Add slow GPU-composited ambient motion across Genre Aura, Velvet Cinema, Latest Watch, and Poster Mosaic

## Summary
Bring subtle, battery-friendly ambient movement to non-minimal background themes (`<400` lines/file; `<300` lines/CSS; `web/package-lock.json` untouched):

1. **Counter-Drifting Oversized Layers & Ken Burns / Mosaic Pan (`backdrops.css`, `motion.css`)**:
   - Move `Genre Aura` and `Velvet Cinema` radial washes onto oversized `::before` / `::after` pseudo-layers driven by `--aura-1` and `--aura-2` mood tokens and animate them with slow `24s–34s` compositor-only `translate3d` + `scale` keyframes.
   - Add `28s` Ken Burns drift to `.ambient-latest-img` and `36s` diagonal collage pan to `.ambient-mosaic-grid` (`inset: -64px`).
   - Keep `Obsidian Minimal` static and disable all ambient backdrop animations under `@media (prefers-reduced-motion: reduce)`.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests, CSS custom-property invariants, and Playwright E2E + `@axe-core/playwright` assertions verify behavioral invariants and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. `Genre Aura`, `Velvet Cinema`, `Latest Watch`, and `Poster Mosaic` drift slowly via GPU-composited transforms while `Obsidian Minimal` and `prefers-reduced-motion` stay still.
2. Vitest, CSS invariants, Playwright E2E, and SpecOps invariants pass with `web/package-lock.json` untouched.
