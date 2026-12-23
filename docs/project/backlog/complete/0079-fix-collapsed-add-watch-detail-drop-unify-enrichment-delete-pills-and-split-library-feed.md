---
id: '0079'
title: "Fix InlineAddMoviePanel collapsed-details drop, unify enrichment/delete/pill primitives, and split LibraryView (355L) & useWatchFeed (336L)"
status: Complete
prs: ["#128"]
created: 2026-12-22
persona: Sam
target_bc: web
dependencies:
  - TASK-0078
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0010
governing_stories:
  - US-0079
---

# TASK-0079: Fix InlineAddMoviePanel collapsed-details drop, unify enrichment/delete/pill primitives, and split LibraryView (355L) & useWatchFeed (336L)

## Summary
1. **Fix Data-Loss Bug & Unify Watch Row Primitives**: Always include non-empty `enrichment` values on `Save Watch` even if `− Hide details` was collapsed (`InlineAddMoviePanel.tsx`); share `makeEnrichmentDraft` (with consistent alphabetical pill sorting and external tile sync) and `draftToWatchPayload` in `WatchEnrichmentFields.tsx`; extract `<ConfirmDeleteControl>` (with `Escape` cancel and `try/finally`, fixing `MovieCard.tsx`) and `<WatchPillsRow>` (aligning `.companion-pill` and `One & Done` badges across `MovieCardDetails`, `CompactWatchRow` [287L -> ~210L], and `MovieDetailDrawer`).
2. **Decompose `LibraryView` (355L) & `useWatchFeed` (336L) + Hygiene**: Extract pure reconciliation logic into `watchFeedReconcile.ts` (`useWatchFeed.ts` -> ~195L) and `<LibraryToolbar>` / `<RewatchPickBanner>` out of `LibraryView.tsx` (~220L; dynamic sort/filter heading, decoupled `showFilterBar`); remove dead `BottomNav.showWrapped` & `SelectedWatchMovie.current_rating`, and avoid double `localStorage` mount reads in `useTheme.ts`.

## Definition of Done
1. Collapsed add-watch details persist cleanly on save, Detailed Feed & Compact List share identical enrichment/delete/pill behavior, and `LibraryView` / `useWatchFeed` / `CompactWatchRow` are each `<230` lines.
