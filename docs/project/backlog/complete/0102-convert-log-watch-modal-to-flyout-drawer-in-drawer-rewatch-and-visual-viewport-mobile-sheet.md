---
id: '0102'
title: "Convert LogWatchModal to unified DrawerShell flyout, in-drawer rewatch push, and mobile visualViewport sheet"
status: Complete
prs: ["#154"]
created: 2026-12-23
persona: Quinn
target_bc: web
dependencies:
  - TASK-0095
  - TASK-0101
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0011
governing_stories:
  - US-0102
---

# TASK-0102: Convert LogWatchModal to unified DrawerShell flyout, in-drawer rewatch push, and mobile visualViewport sheet

## Summary
Unify watch logging into `<DrawerShell>` and eliminate mobile keyboard / Safari auto-zoom displacement (`<400` lines/file; 12 CSS files `<300` lines each; `web/package-lock.json` untouched):

1. **Unified `DrawerShell` LogWatch Flyout & In-Drawer Rewatch Push (`DrawerShell.tsx`, `LogWatchModal.tsx`, `MovieDetailDrawer.tsx`, `modals.css`)**:
   - Render `LogWatchModal` through `<DrawerShell>` (`backdropClassName="drawer-backdrop-form"`, `panelClassName="log-watch-drawer-panel"`) preserving `.log-watch-header`, `.log-watch-body`, and `.log-watch-footer`.
   - Convert `+ Log Rewatch` inside `MovieDetailDrawer` to push in-place inside the same `<DrawerShell>` (`← Back to <title>`) instead of stacking a second dialog.
2. **Mobile `visualViewport` Sheet, Container-Only Focus Scroll & `16px` Inputs (`DrawerShell.tsx`, `LibraryFilterFlyout.tsx`, `MovieAutocomplete.tsx`, `drawer.css`, `app.css`, `tokens.css`)**:
   - Sync `window.visualViewport` height/offset to `--vv-height` / `--vv-top` for `.drawer-backdrop-form` at `<= 767px`.
   - Replace `Element.scrollIntoView()` in `.log-watch-body` `onFocusCapture` with container-local `scrollTop` math gated until after the enter transition settles, blur `MovieAutocomplete` on select, and enforce `font-size: 1rem` on mobile `.input` fields.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests and Playwright E2E + `@axe-core/playwright` assertions verify behavioral invariants and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. `LogWatchModal` opens as a unified `<DrawerShell>` flyout, `+ Log Rewatch` pushes in-place inside `MovieDetailDrawer`, and mobile form sheets track `visualViewport` without pushing fields off-screen.
2. Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass with `web/package-lock.json` untouched.
