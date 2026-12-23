---
id: '0104'
title: "Add AnimatedAccordion fold keyframes, flex-gap compensation, and remove lingering compact editor divider"
status: Complete
prs: ["#154"]
created: 2026-12-23
persona: Quinn
target_bc: web
dependencies:
  - TASK-0091
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0011
governing_stories:
  - US-0104
---

# TASK-0104: Add AnimatedAccordion fold keyframes, flex-gap compensation, and remove lingering compact editor divider

## Summary
Fix snapping accordion collapse and the lingering `border-top` divider in `CompactWatchRow` (`<400` lines/file; `<300` lines/CSS; `web/package-lock.json` untouched):

1. **Symmetric Accordion Fold Keyframes & Flex-Gap Compensation (`motion.css`, `tokens.css`, `app.css`, `modals.css`)**:
   - Define `--accordion-gap: 8px;` and add `@keyframes mr-accordion-fold` (`1fr -> 0fr`, `margin-top: 0 -> calc(-1 * var(--accordion-gap))`, `opacity: 1 -> 0`) paired with `mr-accordion-unfold` (`220ms`) so closing animates smoothly without an unmount gap jump.
2. **Remove Redundant `.compact-row-editor` Divider (`compact_list.css`)**:
   - Drop `border-top: 1px solid var(--border-subtle)` from `.compact-row-editor` (relying on `.enrichment-panel`'s self-contained border).

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests and Playwright E2E assertions verify accordion open/closing states and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. `<AnimatedAccordion>` animates smoothly on both open and close with zero post-unmount layout jump and no lingering divider in `CompactWatchRow`.
2. Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass with `web/package-lock.json` untouched.
