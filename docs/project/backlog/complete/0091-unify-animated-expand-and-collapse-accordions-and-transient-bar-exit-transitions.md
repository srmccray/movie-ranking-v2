---
id: '0091'
title: "Unify animated expand/collapse accordions and transient bar exit transitions"
status: Complete
prs:
  - "#141"
created: 2026-12-23
persona: Quinn
target_bc: web
dependencies:
  - TASK-0090
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0011
governing_stories:
  - US-0091
---

# TASK-0091: Unify animated expand/collapse accordions and transient bar exit transitions

## Summary
Replace one-way conditional mounts with smooth two-way expand/collapse and exit transitions across inline detail editors and transient toolbars (`<400` lines/file; `web/package-lock.json` untouched):

1. **Shared `<AnimatedAccordion>` (`MovieCardDetails.tsx`, `CompactWatchRow.tsx`, `LogWatchModal.tsx`, `motion.css`)**:
   - Replace `{editing && <div className="accordion-shell is-open">}` and un-animated conditional mounts in `CompactWatchRow` and `LogWatchModal` with a shared `<AnimatedAccordion open={...}>` using `0fr <-> 1fr` CSS grid transitions and `inert` / exit-presence handling so collapsed controls stay out of Tab order.
2. **Transient Bar Exit Transitions (`BulkWatchActionBar.tsx`, `LibraryToolbar.tsx`, `motion.css`)**:
   - Wire `useExitPresence` to `BulkWatchActionBar` and `RewatchPickBanner` so clearing selection or clicking `Dismiss` animates out cleanly before unmounting.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests and Playwright E2E + `@axe-core/playwright` assertions verify behavioral invariants and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. Expanding and collapsing inline details in `MovieCardDetails`, `CompactWatchRow`, and `LogWatchModal` animates smoothly in both directions without exposing collapsed inputs to Tab navigation.
2. `BulkWatchActionBar` and `RewatchPickBanner` animate cleanly on exit; Vitest, Playwright E2E, and SpecOps invariants pass with `web/package-lock.json` untouched.
