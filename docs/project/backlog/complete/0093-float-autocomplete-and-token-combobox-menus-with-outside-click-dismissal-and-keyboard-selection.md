---
id: '0093'
title: "Float MovieAutocomplete and TokenPillInput menus with outside-click dismissal and keyboard selection"
status: Complete
prs:
  - "#144"
created: 2026-12-23
persona: Sam
target_bc: web
dependencies:
  - TASK-0079
  - TASK-0082
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0002
governing_stories:
  - US-0093
---

# TASK-0093: Float MovieAutocomplete and TokenPillInput menus with outside-click dismissal and keyboard selection

## Summary
Fix layout-shifting inline suggestion lists and missing combobox dismissal/keyboard controls in `MovieAutocomplete` and `TokenPillInput` (`<400` lines/file; `web/package-lock.json` untouched):

1. **Floating Overlay Menus (`modals.css`, `drawer.css`)**:
   - Position `.autocomplete-list` and `.token-suggestions-list` as `position: absolute; left: 0; right: 0; top: calc(100% + 4px); z-index: var(--z-popover)` overlays with elevation shadow so opening results never shoves feed cards or modal footers downward.
2. **Outside-Click / Blur Dismissal & Keyboard Selection (`MovieAutocomplete.tsx`, `TokenPillInput.tsx`)**:
   - Dismiss open dropdowns on outside `pointerdown` and focus-out, add `aria-activedescendant` option IDs, add `ArrowDown` / `ArrowUp` / `Enter` suggestion selection to `TokenPillInput`, and preserve un-committed `inputValue` when clicking `+` quick-add chips.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests and Playwright E2E + `@axe-core/playwright` assertions verify behavioral invariants and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. Both `MovieAutocomplete` and `TokenPillInput` float over layout without vertical shifts, dismiss on outside click/blur, support arrow-key selection, and preserve draft input when clicking quick-add chips.
2. Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass with `web/package-lock.json` untouched.
