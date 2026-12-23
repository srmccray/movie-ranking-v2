---
id: '0092'
title: "Add dialog focus trapping, LogWatchModal primary focus, and Analytics drilldown back-navigation state preservation"
status: Complete
prs:
  - "#141"
created: 2026-12-23
persona: Quinn
target_bc: web
dependencies:
  - TASK-0089
  - TASK-0090
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0009
governing_stories:
  - US-0092
---

# TASK-0092: Add dialog focus trapping, LogWatchModal primary focus, and Analytics drilldown back-navigation state preservation

## Summary
Close keyboard focus-management gaps across `aria-modal` dialogs, the Account popover, and pushed `AnalyticsDrilldownDrawer` views (`<400` lines/file; `web/package-lock.json` untouched):

1. **Modal Focus Containment & Popover Focus-Out (`useDialogLifecycle.ts`, `DrawerShell.tsx`, `LogWatchModal.tsx`, `TopNavBar.tsx`)**:
   - Extend `useDialogLifecycle` with `containerRef` `Tab` / `Shift+Tab` wrapping inside `aria-modal="true"` dialogs.
   - Focus the primary rating control (`StarRating`) when `LogWatchModal` opens instead of the `✕` Close button, and close `TopNavBar` `.account-popover` when focus leaves `menuWrapRef` or a tab changes.
2. **Drilldown `Escape` Pop-Back & Scroll/Focus Preservation (`AnalyticsDrilldownDrawer.tsx`)**:
   - Remove the duplicate `useDialogLifecycle` call, handle `Escape` to pop back from a pushed `MovieDetailDrawer` to the drilldown list before closing the drawer, and restore the drilldown scroll offset and movie trigger focus on `← Back`.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests and Playwright E2E + `@axe-core/playwright` assertions verify behavioral invariants and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. `Tab` and `Shift+Tab` stay trapped inside open flyouts and `LogWatchModal`, `LogWatchModal` focuses the rating control on open, and `AnalyticsDrilldownDrawer` preserves scroll and trigger focus across push/pop.
2. Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass with `web/package-lock.json` untouched.
