---
id: '0026'
title: "Responsive cinema UI, view modes & mobile UX revamp"
status: Complete
prs:
  - "#36"
created: 2026-12-21
persona: Quinn
target_bc: web
dependencies:
  - TASK-0025
governing_adrs:
  - ADR-0017
  - ADR-0022
  - ADR-0026
governing_prds:
  - PRD-0011
governing_stories:
  - US-0031
---

# TASK-0026: Responsive cinema UI, view modes & mobile UX revamp

## Summary
Refresh the React/Vite design system into an OLED cinema dark theme (`tokens.css`, `app.css`, `cinema.css` keeping all files `<300` lines), decompose `<BottomNav />` and `<PosterWallCard />`, add a thumb-zone mobile (`<768px`) bottom navigation bar (`Movies`, `Analytics`, `+ Log` jump-to-composer, ready for `Wrapped` in `TASK-0028`) with `>=44px` touch targets, refine desktop (`>=1024px`) multi-column cinema layout, add a library view-mode toggle between **Detailed Feed** and **Compact Poster Wall** (dense `2:3` poster grid opening `<MovieDetailDrawer />`), and convert inline star/favorite/metadata edits to **in-place optimistic tile patching** (`onTilePatched` with error rollback) so infinite-scroll position and loaded pages `1..N` are preserved without full-feed refetch flash.

## Mutation & Property Scope
Playwright E2E + `@axe-core/playwright` WCAG 2.1 AA verification across `390x844` mobile and `1440x900` desktop viewports (`web/e2e/app.spec.ts`), Vitest view-mode & optimistic rollback tests, and `prefers-reduced-motion` checks.

## Definition of Done
1. Mobile (`390x844`) renders thumb-zone `<BottomNav />` with `>=44px` targets and zero horizontal overflow; desktop (`1440x900`) renders multi-column cinema layout.
2. Library toggles cleanly between **Detailed Feed** and **Compact Poster Wall**, and clicking/tapping any poster opens `<MovieDetailDrawer />`.
3. Inline rating and `♥` favorite mutations patch tiles in place optimistically without resetting scroll or flashing a loading grid, and `@axe-core/playwright` reports 0 serious/critical violations.
