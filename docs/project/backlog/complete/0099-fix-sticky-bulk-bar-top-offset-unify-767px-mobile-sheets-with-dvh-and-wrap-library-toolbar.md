---
id: '0099'
title: "Fix sticky BulkWatchActionBar offset, unify 767px mobile bottom sheets with dvh, and wrap LibraryToolbar"
status: Complete
prs:
  - "#150"
created: 2026-12-23
persona: Quinn
target_bc: web
dependencies:
  - TASK-0082
  - TASK-0089
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0011
governing_stories:
  - US-0099
---

# TASK-0099: Fix sticky BulkWatchActionBar offset, unify 767px mobile bottom sheets with dvh, and wrap LibraryToolbar

## Summary
Align mobile breakpoints, sticky offsets, and narrow-viewport toolbar wrapping across Movies overlays and toolbars (`<400` lines/file; `web/package-lock.json` untouched):

1. **Sticky `BulkWatchActionBar` Offset (`compact_list.css`)**:
   - Change `.bulk-action-bar` from `top: 72px` (which exposes scrolling rows above the bar because `.top-bar` is not sticky) to `top: var(--space-3)` with frosted surface background.
2. **Unified `767px` Bottom-Sheet Breakpoint & `dvh` Safe Area (`drawer.css`, `modals.css`, `motion.css`)**:
   - Align mobile bottom-sheet breakpoints from `640px` to `767px` (matching `BottomNav` and `CompactWatchRow`), switch `88vh` to `88dvh`, and include `env(safe-area-inset-bottom, 0px)` padding on mobile `.drawer-panel` and `.filter-flyout-footer`.
3. **Narrow Toolbar Wrapping & Reduced-Motion Quick Log (`app.css`, `cinema.css`, `App.tsx`)**:
   - Allow `.view-mode-toggle` and `LibraryToolbar` controls to wrap cleanly on `375px–390px` viewports without horizontal overflow, and honor `prefersReducedMotion()` in `App.tsx` `BottomNav` `+ Log` `scrollIntoView`.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests and Playwright E2E + `@axe-core/playwright` assertions verify behavioral invariants and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. `BulkWatchActionBar` pins cleanly near the top viewport edge, drawers/modals use `767px` `dvh` bottom sheets, `LibraryToolbar` fits `375px` screens without overflow, and `+ Log` respects `prefers-reduced-motion`.
2. Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass with `web/package-lock.json` untouched.
