---
id: '0096'
title: "Reconcile LibraryFilterBar counts, search debounce, flyout Reset, and WatchFormatBadge tab stops"
status: Complete
prs:
  - "#144"
created: 2026-12-23
persona: Sam
target_bc: web
dependencies:
  - TASK-0078
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0011
governing_stories:
  - US-0096
---

# TASK-0096: Reconcile LibraryFilterBar counts, search debounce, flyout Reset, and WatchFormatBadge tab stops

## Summary
Fix filter state race conditions, inaccurate badge counts, and redundant tab stops in library filtering and format badges (`<400` lines/file; `web/package-lock.json` untouched):

1. **Accurate `advancedCount` & Race-Free Search Debounce (`LibraryFilterBar.tsx`, `LibraryFilterFlyout.tsx`)**:
   - Include `min_rating === 4` in `advancedCount` when `Filters` reflects flyout-configurable fields (or align badge semantics cleanly), use a latest-filters ref inside the 200ms search debounce so rapid chip toggles (`♥ Favorites`, `4+ ★`) never clobber pending search text, and keep `LibraryFilterFlyout` `Reset` consistent with preserving `q`.
2. **Non-Interactive Format Badge Ergonomics (`WatchFormatIcon.tsx`, `app.css`)**:
   - Remove redundant `tabIndex={0}` from decorative `<WatchFormatBadge>` (`role="img"` + `aria-label` + hover tooltip) and adjust tooltip positioning so left-edge badges never clip inside card or drawer overflow bounds.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests and Playwright E2E + `@axe-core/playwright` assertions verify behavioral invariants and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. Combining debounced search with quick-filter chips preserves all active filters, `Filters` count and `Reset` behave predictably, and Tab navigation skips non-interactive format badges.
2. Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass with `web/package-lock.json` untouched.
