---
id: '0124'
title: "Render AmbientBackdrop across Wrapped page chrome while preserving opaque story stage"
status: Complete
prs:
  - "#189"
created: 2026-12-24
persona: Quinn
target_bc: web
dependencies:
  - TASK-0064
  - TASK-0069
governing_adrs:
  - ADR-0002
  - ADR-0017
governing_prds:
  - PRD-0009
governing_stories:
  - US-0124
---

# TASK-0124: Render AmbientBackdrop across Wrapped page chrome while preserving opaque story stage

## Summary
Keep `<AmbientBackdrop />` mounted when the user switches to the `Wrapped` tab (`<400` lines/file; `web/package-lock.json` untouched):

1. **Unconditional Signed-In Backdrop (`web/src/App.tsx`)**:
   - Remove the `tab !== "wrapped" &&` guard around `<AmbientBackdrop backdrop={backdrop} snapshot={snapshot} />` so `Poster Mosaic`, `Latest Watch`, `Genre Aura`, `Velvet Cinema`, and `Obsidian Minimal` render consistently in the top header and page chrome around `.wrapped-story-card`.
   - `.wrapped-story-card` retains its opaque full-bleed chapter gradients and `<WrappedBackdropWash />` so story contrast stays isolated.

## Generative Property Invariants & Mutation Testing Scope
Vitest component tests (`BackdropTheme.test.tsx`) verify `<AmbientBackdrop />` remains mounted across `Poster Mosaic` and `Latest Watch` on the `Wrapped` tab; Playwright E2E + `@axe-core/playwright` verify WCAG 2.1 AA contrast; zero backend domain modules mutated.

## Definition of Done
1. Switching to `Wrapped` preserves the active `<AmbientBackdrop />` behind the header/chrome while keeping the story stage opaque.
2. Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass with `web/package-lock.json` untouched.
