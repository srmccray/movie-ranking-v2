---
id: '0070'
title: "Convert LibraryFilterModal from centered dialog to full-height right-edge slide-over flyout drawer with sticky Reset/Show Results footer"
status: Complete
prs:
  - "#114"
created: 2026-12-22
persona: Sam
target_bc: web
dependencies:
  - TASK-0036
  - TASK-0060
  - TASK-0066
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0011
governing_stories:
  - US-0070
---

# TASK-0070: Convert LibraryFilterModal from centered dialog to full-height right-edge slide-over flyout drawer with sticky Reset/Show Results footer

## Summary
Replace the centered `.log-watch-modal` container in `LibraryFilterModal.tsx` with the app's right-edge slide-over flyout drawer pattern (`.drawer-backdrop` + `.drawer-panel`) featuring pinned header/footer chrome and an independently scrollable body (`<400` lines/file across TSX/CSS; `0` new npm packages — `web/package-lock.json` untouched):

1. **Right-Edge Slide-Over Flyout Container (`LibraryFilterModal.tsx`, `drawer.css`)**:
   - Render `LibraryFilterModal` inside `.drawer-backdrop` and `.drawer-panel.filter-flyout-panel` (`role="dialog"`, `aria-modal="true"`, `aria-label="Advanced library filters"`) so desktop slides in full-height (`100dvh`) from the right edge (reusing `TASK-0060` `.drawer-panel` motion) and mobile (`<= 640px`) adapts cleanly to a bottom sheet.
2. **Sticky Header & Sticky Action Footer (`LibraryFilterModal.tsx`, `drawer.css`)**:
   - Split the flyout into fixed `.drawer-header` (`Filter Watched Library` + `Close filters`), scrollable `.filter-flyout-body` (`flex: 1; overflow-y: auto`), and pinned `.filter-flyout-footer` (`Reset` + `Show Results`) so action buttons stay immediately clickable regardless of vocabulary pill length.
3. **Focus Restoration & Verification Scope (`LibraryFilterBar.tsx`, `LibraryFilterModal.tsx`, `LibrarySearchAndDrawer.test.tsx`)**:
   - Capture the `Filters` trigger element when opening and restore focus to it on close/apply/reset/`Escape`.
   - Verify all existing filter unit tests, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass cleanly.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit, component, and Playwright E2E/@axe-core/playwright assertions verify behavioral invariants and WCAG 2.1 AA compliance (zero backend domain changes required).

## Definition of Done
1. Clicking `Filters` opens a full-height right-edge slide-over flyout on desktop (bottom sheet on mobile) with a scrollable body and pinned `Reset` / `Show Results` footer, returning focus on close.
2. All files stay `<400` lines, `web/package-lock.json` remains untouched, and Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass cleanly.
