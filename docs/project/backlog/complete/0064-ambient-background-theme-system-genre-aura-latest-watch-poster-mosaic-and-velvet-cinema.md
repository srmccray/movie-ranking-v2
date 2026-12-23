---
id: '0064'
title: "Add selectable viewport-fixed ambient background themes (Genre Aura default, Latest Watch Glow, Poster Wall Mosaic, Velvet Cinema, Obsidian Minimal) in the Account menu"
status: Complete
prs:
  - "#99"
created: 2026-12-22
persona: Quinn
target_bc: web
dependencies:
  - TASK-0038
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0009
governing_stories:
  - US-0064
---

# TASK-0064: Add selectable viewport-fixed ambient background themes (Genre Aura default, Latest Watch Glow, Poster Wall Mosaic, Velvet Cinema, Obsidian Minimal) in the Account menu

## Summary
Add a two-axis (`Color Mode` × `Backdrop`) ambient background theming system configurable from the Account popover (`<400` lines/file across TSX/TS/CSS; `0` backend API changes; `0` new npm packages — `web/package-lock.json` untouched):

1. **Backdrop State, Genre Mood Resolver & Snapshot Cache (`web/src/hooks/useBackdropTheme.ts`, `web/src/main.tsx`)**:
   - Implement `BackdropPreference = "genre_aura" | "latest_poster" | "poster_mosaic" | "velvet_cinema" | "minimal"`, defaulting to `"genre_aura"` (`localStorage["mr_backdrop"]`) and synchronously initializing `data-backdrop` / `data-genre-mood` on `<html>` before first React paint in `main.tsx` (zero FOUC).
   - Derive dominant genre mood family (`horror_thriller | scifi_action | drama_romance | comedy_adventure | mystery_crime | minimal`), `latestPosterUrl`, and up to 16 distinct `mosaicPosterUrls` from unfiltered recent `WatchTile` items (`feedPage.items`), caching a lightweight snapshot in `localStorage["mr_backdrop_snapshot"]` (cleared on sign-out) so filtered searches and page reloads preserve the atmosphere.
2. **Viewport-Fixed `<AmbientBackdrop />` & Dark/Light Vignette Scrims (`web/src/components/AmbientBackdrop.tsx`, `web/src/styles/backdrops.css`, `web/src/App.tsx`)**:
   - Render an `aria-hidden="true"` viewport-fixed (`position: fixed; inset: 0; z-index: -1; pointer-events: none; overflow: hidden`) backdrop layer active across `Movies`, `Analytics`, loading, and auth views (suppressed while `tab === "wrapped"`):
     - `genre_aura`: Multi-stop radial/linear theater mesh tuned per genre mood family across both `data-theme="dark"` and `data-theme="light"`.
     - `latest_poster`: Diffused (`filter: blur(56px) saturate(1.45)`) cached TMDB poster wash with `onError` fallback and adaptive vignette scrim.
     - `poster_mosaic`: Soft-focus, subtly tilted widescreen periphery mosaic of up to 12–16 distinct watched posters masked with a center-protecting radial scrim so `.top-bar` and `.app-shell` retain full WCAG AA legibility.
     - `velvet_cinema`: Classic movie-palace crimson curtain & warm projector-gold spotlight preset.
     - `minimal`: Clean Obsidian Violet / Editorial Daylight baseline aura.
3. **Account Popover Selector (`web/src/components/TopNavBar.tsx`)**:
   - Add an accessible `Backdrop` selector (`role="group"`, `aria-label="Background atmosphere"`, `aria-pressed` buttons in a compact 2-column chip grid with color-swatch indicators, widening `.account-popover` to `min-width: 268px; max-width: calc(100vw - 24px)` for zero `390px` mobile overflow) inside `.account-popover` beneath `Theme` (`System | Dark | Light`).
4. **Verification Scope**:
   - Add Vitest unit & component tests (`BackdropTheme.test.tsx`) covering `"genre_aura"` default, genre-to-mood resolution & empty-library fallback, unfiltered snapshot retention across filtered searches + sign-out cleanup, and Account Popover switching/persistence across all 5 backdrops.
   - Add Playwright E2E + `@axe-core/playwright` verification across Dark and Light modes verifying `0` serious/critical WCAG 2.1 AA contrast violations and `0` vertical gradient tiling.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit & component specs verifying `"genre_aura"` default, deterministic genre-to-mood mapping & empty fallback, unfiltered snapshot retention across filters, sign-out cleanup, and Account Popover persistence across all 5 backdrops.

## Definition of Done
1. Account popover exposes all 5 backdrop options (`Genre Aura` default, `Latest Watch Glow`, `Poster Wall Mosaic`, `Velvet Cinema`, `Obsidian Minimal`) persisting across reloads and adapting cleanly to Dark/Light modes without wrapping/tiling or covering Wrapped's stage.
2. All files stay `<400` lines, `web/package-lock.json` remains untouched, and Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass cleanly.
