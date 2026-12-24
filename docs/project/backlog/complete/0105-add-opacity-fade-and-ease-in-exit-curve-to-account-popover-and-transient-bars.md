---
id: '0105'
title: "Add opacity fade and ease-in exit curve to Account popover and transient bars"
status: Complete
prs: ["#157"]
created: 2026-12-23
persona: Quinn
target_bc: web
dependencies:
  - TASK-0090
  - TASK-0091
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0011
governing_stories:
  - US-0105
---

# TASK-0105: Add opacity fade and ease-in exit curve to Account popover and transient bars

## Summary
Eliminate the mid-close stall on the Account popover and transient bars while keeping Axe WCAG AA audits deterministic (`<400` lines/file; `<300` lines/CSS; `web/package-lock.json` untouched):

1. **Opacity Fade & Accelerating Exit Easing (`tokens.css`, `motion.css`, `TopNavBar.tsx`)**:
   - Add `--ease-in-ui: cubic-bezier(0.4, 0, 1, 1);`, start `mr-popover-exit` at `opacity: 1; transform: scale(1) translateY(0)` -> `opacity: 0; transform: scale(0.95) translateY(-6px)` over `160ms var(--ease-in-ui)`, and apply matching `opacity: 1 -> 0` + `--ease-in-ui` exits to `mr-menu-fold` and `mr-sticky-bar-exit`.
2. **Settled-Animation Playwright Accessibility Guard (`web/e2e/helpers.ts`)**:
   - Wait for `[data-state="closing"]` count `0` and finite short animations to settle inside `expectAccessible` before running `AxeBuilder.analyze()`.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests and Playwright E2E + `@axe-core/playwright` assertions verify behavioral invariants and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. Closing the Account popover fades smoothly to `opacity: 0` without pausing mid-shrink or snapping on unmount.
2. Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass with `web/package-lock.json` untouched.
