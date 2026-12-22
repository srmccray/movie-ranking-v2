---
id: '0035'
title: "Wrapped kinetic story-stage visual & share-card overhaul"
status: Complete
prs:
  - "#66"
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
Implement the **Neon Cinema Aura + Blurred TMDB Poster Color-Wash Hybrid** selected from `TASK-0034` (`docs/explanation/wrapped-visual-design-options.md`) across `YearInReviewView.tsx`, `WrappedSlideCard.tsx`, `WrappedStageVisuals.tsx`, `wrapped.css`, and `wrappedCanvas.ts`—transforming Wrapped from flat list cards into an expressive, per-slide themed `9:16` story stage with a 3-layer aura + blurred poster backdrop, embedded SVG Genre Aura visuals, staggered 3-poster podium collage, kinetic reveal typography (`prefers-reduced-motion` compliant), tap-zone/keyboard navigation, and an upgraded matching `<canvas>` PNG summary card (`0` new npm dependencies, `<400` lines per file).

## Architecture & Visual Spec
1. **3-Layer Hybrid Backdrop**:
   - **Layer 0 (Neon Cinema Aura Base Mesh)**: Per-slide multi-stop radial gradients (`opening` indigo/violet, `genres` emerald/cyan, `credits` amber/crimson, `eras` cobalt/gold, `podium` royal obsidian/gold) providing chromatic progression and an instant `null`-poster fallback.
   - **Layer 1 (Blurred Cached TMDB Poster Color-Wash)**: Decorative `<img aria-hidden="true" />` sourced directly from `WrappedResponse` (`podium[0]` on `opening`/`podium`, `podium[1] ?? podium[0]` on `genres`, `podium[2] ?? podium[0]` on `credits`, `biggest_blockbuster ?? hidden_gem ?? podium[0]` on `eras`), `inset: -14%`, `filter: blur(42px) saturate(1.55) brightness(0.75)`, opacity `0.36` (`0.46` on `podium`), `onError` hide fallback, and cross-fade disabled under `prefers-reduced-motion: reduce`.
   - **Layer 2 (WCAG 2.1 AA Vignette Scrim & Frosted Cards)**: Directional scrim (`rgba(8, 11, 19, 0.50)` -> `0.90`) + frosted glass surfaces (`rgba(11, 15, 26, 0.72)`, `backdrop-filter: blur(12px)`).
2. **Per-Slide Expressive Visuals**:
   - `opening`: Giant `clamp()` hero counter + Bento stat grid.
   - `genres`: Live inline polar SVG Genre Aura radar silhouette + Archetype spotlight.
   - `credits`: Featured `#1` auteur spotlight + cast pill cluster.
   - `eras`: SVG era-span timeline bar + poster highlight cards + `Theater / Home / Airplane` format proportion meters.
   - `podium`: Staggered `#2 — #1 — #3` 3-poster hero podium.
3. **Stage Navigation & Modularity**:
   - Left/right story edge tap zones alongside accessible `Previous slide` / `Next slide` buttons, progress segments, and `ArrowLeft`/`ArrowRight` keyboard navigation.
   - Modularize visuals into `WrappedStageVisuals.tsx` so every file remains strictly `<400` lines.
4. **Taint-Safe Hybrid `<canvas>` Share Card**:
   - `720x1280` PNG export in `wrappedCanvas.ts` painting the Neon Cinema Aura mesh, vector mini Genre Aura polygon, staggered 3-poster podium, and—when `posterImages[0]` loads with `crossOrigin="anonymous"`—a blurred `#1` poster color-wash beneath the scrim (automatically falling back to pure Neon Cinema Aura if CORS blocks pixel readback).

## Mutation & Property Scope
Frontend Vitest specs (`web/src/__tests__/WrappedView.test.tsx`) plus Playwright E2E + `@axe-core/playwright` WCAG 2.1 AA contrast & reduced-motion checks.

## Definition of Done
1. Wrapped implements the **Neon Cinema Aura + Blurred TMDB Poster Color-Wash Hybrid** across all 5 slides with embedded SVG/poster visuals, tap-zone + keyboard/button navigation, and matching taint-safe `<canvas>` PNG export.
2. All source files stay under 400 lines, zero npm dependencies are added, `prefers-reduced-motion` disables transitions/reveals cleanly, and `@axe-core/playwright` reports 0 serious or critical WCAG 2.1 AA violations.
