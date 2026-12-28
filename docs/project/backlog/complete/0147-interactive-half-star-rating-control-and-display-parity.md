---
id: '0147'
title: "Interactive half-star StarRating control and 0.5–5.0 display formatting parity"
status: Complete
prs: ["#247"]
created: 2026-12-27
persona: Quinn
target_bc: web
dependencies:
  - TASK-0146
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0017
  - ADR-0026
  - ADR-0030
governing_prds:
  - PRD-0002
governing_stories:
  - US-0147
---

# TASK-0147: Interactive half-star StarRating control and 0.5–5.0 display formatting parity

## Summary
Upgrade `<StarRating>` and all rating readouts across the React UI to support `0.5–5.0` half-star increments cleanly:

1. **Format Helper (`web/src/constants.ts`)**: Add `formatRating(rating)` so whole stars render `4` and half stars render `4.5`.
2. **Half-Star `<StarRating>` (`web/src/components/StarRating.tsx`)**:
   - Render crisp `<clipPath>` left-half filled star SVGs in both Dark and Light modes.
   - Support pointer left/right half-star hover & click, repeat-tap `.5` toggle on touch, and `0.5`-step `ArrowLeft`/`ArrowRight` keyboard controls with full ARIA clarity.
3. **Display Parity**: Apply `formatRating` consistently across `MovieCard`, `CompactWatchRow`, `PosterWallGrid`, `WatchlistCard`, `CompactWatchlistRow`, `WatchlistPosterWallGrid`, `MovieDetailSections`, `RewatchPickBanner`, and filters.

## Generative Property Invariants & Mutation Testing Scope
- Pure UI component slice verified by Vitest and Playwright E2E + `@axe-core/playwright`.

## Definition of Done
1. Users can select and inspect `0.5–5.0` half-star ratings across all `Movies`, `Watchlist`, and `MovieDetailDrawer` views.
2. Full Python, Web, Playwright E2E, Infra, and SpecOps preflight passes with all files `<400` lines.
