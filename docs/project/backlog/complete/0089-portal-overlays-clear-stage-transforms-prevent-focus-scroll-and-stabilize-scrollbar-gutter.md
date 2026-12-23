---
id: '0089'
title: "Portal overlays to document.body, clear post-settle stage transforms, prevent off-screen focus scroll, and stabilize scrollbar gutter"
status: Complete
prs:
  - "#141"
created: 2026-12-23
persona: Quinn
target_bc: web
dependencies:
  - TASK-0078
  - TASK-0082
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0011
governing_stories:
  - US-0089
---

# TASK-0089: Portal overlays to document.body, clear post-settle stage transforms, prevent off-screen focus scroll, and stabilize scrollbar gutter

## Summary
Eliminate the leftward page flicker and viewport-containment bug when opening `MovieDetailDrawer`, `LibraryFilterFlyout`, `AnalyticsDrilldownDrawer`, and `LogWatchModal` (`<400` lines/file; `web/package-lock.json` untouched):

1. **Portal Overlays & Clear Stage Transform Containment (`DrawerShell.tsx`, `LogWatchModal.tsx`, `motion.css`)**:
   - Render `DrawerShell` and `LogWatchModal` via `createPortal(..., document.body)` so fixed backdrops are never trapped inside `.view-stage` or `.library-feed-stage` (`960px` `.app-shell`).
   - Update `mr-stage-settle` in `web/src/styles/motion.css` to end at `transform: none` so settled stages never establish a persistent containing block for fixed descendants.
2. **Prevent Off-Screen Focus Scroll & Clip Backdrops (`useDialogLifecycle.ts`, `drawer.css`, `modals.css`)**:
   - Call `focus({ preventScroll: true })` on `initialFocusRef` inside `useDialogLifecycle` and add `overflow: hidden` to `.drawer-backdrop` and `.log-watch-backdrop` so focusing the initial control at frame 0 while `.drawer-panel` starts at `translateX(100%)` never shifts the page horizontally.
3. **Stabilize Scrollbar Gutter (`tokens.css`, `useDialogLifecycle.ts`)**:
   - Set `scrollbar-gutter: stable` on `html` and apply scrollbar-width `padding-right` compensation during body scroll lock so centered `.app-shell` never jumps horizontally on open/close.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests and Playwright E2E + `@axe-core/playwright` assertions verify behavioral invariants and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. Opening any flyout or modal while scrolled down or on desktop with a visible scrollbar produces zero leftward flicker and spans the full browser viewport cleanly.
2. Vitest, Playwright E2E, `@axe-core/playwright`, and all SpecOps invariants pass with every modified file `<400` lines and `web/package-lock.json` untouched.
