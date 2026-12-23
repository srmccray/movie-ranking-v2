---
id: '0090'
title: "Add symmetric exit animations for flyout drawers, LogWatchModal, and the Account popover"
status: Complete
prs:
  - "#141"
created: 2026-12-23
persona: Quinn
target_bc: web
dependencies:
  - TASK-0089
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0011
governing_stories:
  - US-0090
---

# TASK-0090: Add symmetric exit animations for flyout drawers, LogWatchModal, and the Account popover

## Summary
Ensure closing flyout drawers, `LogWatchModal`, and the Account popover animates out symmetrically instead of unmounting immediately (`<400` lines/file; `web/package-lock.json` untouched):

1. **Shared `useExitPresence` Hook (`web/src/hooks/useExitPresence.ts`)**:
   - Manage `closed -> open -> closing -> closed` lifecycle state with `prefersReducedMotion()` immediate unmount short-circuiting.
2. **Symmetric Exit Choreography (`DrawerShell.tsx`, `LogWatchModal.tsx`, `TopNavBar.tsx`, `motion.css`)**:
   - Wire `DrawerShell`, `LogWatchModal` (retaining the last non-null `movie` snapshot during `closing`), and `TopNavBar` `.account-popover` to `data-state="open" | "closing"`.
   - Add matching exit keyframes in `motion.css` (`mr-drawer-out-right`, `mr-drawer-out-bottom`, `mr-modal-exit`, `mr-popover-exit`, plus backdrop scrim opacity fade while keeping foreground text `opacity: 1` for WCAG AA).

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests and Playwright E2E + `@axe-core/playwright` assertions verify behavioral invariants and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. Closing any flyout drawer, `LogWatchModal`, or Account popover plays a smooth exit transition before unmounting, and snaps immediately under `prefers-reduced-motion: reduce`.
2. Vitest, Playwright E2E, `@axe-core/playwright`, and all SpecOps invariants pass with every file `<400` lines and `web/package-lock.json` untouched.
