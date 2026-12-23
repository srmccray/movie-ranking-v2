---
id: '0078'
title: "Unify <DrawerShell>, useDialogLifecycle, useMovieDetailInspector, and useLibraryVocabulary across flyouts and LogWatchModal"
status: Complete
prs: ["#128"]
created: 2026-12-22
persona: Quinn
target_bc: web
dependencies:
  - TASK-0077
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0011
governing_stories:
  - US-0078
---

# TASK-0078: Unify <DrawerShell>, useDialogLifecycle, useMovieDetailInspector, and useLibraryVocabulary across flyouts and LogWatchModal

## Summary
1. **`useDialogLifecycle` & `<DrawerShell>`**: Unify Escape dismissal, backdrop click, `document.body` scroll lock, `aria-labelledby={titleId}`, initial focus, and `returnFocusTo` restoration across `MovieDetailDrawer`, `AnalyticsDrilldownDrawer`, `LibraryFilterFlyout` (renaming/aligning `LibraryFilterModal.tsx` 343L -> ~205L and fixing its orphaned `titleId`), and `LogWatchModal` (replacing `document.querySelector('input[role="combobox"]')` hacks with ref-based focus return on both Cancel and Save).
2. **`useLibraryVocabulary` & `<VocabularyQuickFilterSection>`**: Deduplicate `api.getVocabulary()` fetching (`WatchEnrichmentFields` + `LibraryFilterFlyout`) and unify the identical Tag and Watched-with pill filter sections.
3. **`useMovieDetailInspector` & `applyDrilldownToWatchFilters`**: Replace the 3x copy-pasted movie detail fetch/state machines (`LibraryView`, `AnalyticsView`, `AnalyticsDrilldownDrawer`) and duplicate drilldown filter mapping (`App.tsx` + `AnalyticsDrilldownDrawer.tsx`).

## Definition of Done
1. Every modal/flyout passes focus-restoration, keyboard `Escape`, and `@axe-core/playwright` checks; `LibraryFilterModal`/`LibraryFilterFlyout` drops well below 250 lines.
