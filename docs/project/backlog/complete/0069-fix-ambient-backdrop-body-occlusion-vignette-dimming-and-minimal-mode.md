---
id: '0069'
title: "Fix Ambient Backdrop body background occlusion, vignette double-dimming, and Obsidian Minimal glow leak across Dark and Light modes"
status: Complete
prs:
  - "#111"
  - "#112"
created: 2026-12-22
persona: Quinn
target_bc: web
dependencies:
  - TASK-0064
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0009
governing_stories:
  - US-0069
---

# TASK-0069: Fix Ambient Backdrop body background occlusion, vignette double-dimming, and Obsidian Minimal glow leak across Dark and Light modes

## Summary
Fix the CSS stacking occlusion and vignette dimming bugs that made all 5 Ambient Backdrop buttons appear to have no visual effect (`<400` lines/file across TSX/CSS; `0` new npm packages — `web/package-lock.json` untouched):

1. **Unblock Backdrop Stacking Plane (`web/src/styles/tokens.css`)**:
   - Keep `html { background-color: var(--bg-canvas); }` as the solid canvas root, change `body { background-color: transparent; }` so `z-index: -1` `.ambient-backdrop` paints visibly between `<html>` and page content instead of being covered by an opaque `body` wall.
   - Mute `body::before` whenever `:root:not([data-backdrop="genre_aura"])` is active (especially `Obsidian Minimal`) while preserving `body::before`'s `position: fixed; background-repeat: no-repeat` invariant.
2. **Restrict Vignette & Boost Distinct Mode Atmospheres (`AmbientBackdrop.tsx`, `backdrops.css`, `App.tsx`)**:
   - Render `.ambient-vignette` only for photographic modes (`latest_poster` and `poster_mosaic`), eliminating the 88% dark vignette crush over `Genre Aura` and `Velvet Cinema`.
   - Add Dark & Light gradients for all 6 `genre_aura` moods (including fallback `mood-minimal` violet-gold cinema aura), `velvet_cinema`, `latest_poster`, and `poster_mosaic`, and mount `<AmbientBackdrop />` across loading and signed-out views as well (still suppressed when `tab === "wrapped"`).
3. **Verification Scope**:
   - Update `BackdropTheme.test.tsx` and `web/e2e/milestone10.spec.ts` to assert `getComputedStyle(document.body).backgroundColor === "rgba(0, 0, 0, 0)"`, verify switching backdrop modes in the Account menu updates visible backdrop styles cleanly, and pass `@axe-core/playwright` in Dark and Light modes.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit, component, and Playwright E2E/@axe-core/playwright assertions verify behavioral invariants and WCAG 2.1 AA compliance (zero backend domain changes required).

## Definition of Done
1. Switching any of the 5 backdrop buttons in the Account menu produces an immediate, unmistakable visual change on screen and persists across full page reloads.
2. All files stay `<400` lines, `web/package-lock.json` remains untouched, and Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass cleanly.
