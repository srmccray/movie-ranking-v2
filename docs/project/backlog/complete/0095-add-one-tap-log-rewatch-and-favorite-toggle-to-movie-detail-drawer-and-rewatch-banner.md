---
id: '0095'
title: "Add one-tap Log Rewatch and interactive Favorite toggle to MovieDetailDrawer and RewatchPickBanner"
status: Complete
prs:
  - "#144"
created: 2026-12-23
persona: Sam
target_bc: web
dependencies:
  - TASK-0089
  - TASK-0090
governing_adrs:
  - ADR-0017
  - ADR-0025
  - ADR-0026
governing_prds:
  - PRD-0002
governing_stories:
  - US-0095
---

# TASK-0095: Add one-tap Log Rewatch and interactive Favorite toggle to MovieDetailDrawer and RewatchPickBanner

## Summary
Turn `MovieDetailDrawer` and `RewatchPickBanner` into actionable watch-logging surfaces across Detailed Feed, Compact List, Poster Wall, and Analytics (`<400` lines/file; `web/package-lock.json` untouched):

1. **One-Tap `+ Log Rewatch` (`MovieDetailDrawer.tsx`, `LibraryToolbar.tsx`, `LogWatchModal.tsx`, `App.tsx`)**:
   - Expose a reusable `LogWatchModal` trigger from `MovieDetailDrawer` and `RewatchPickBanner` pre-populated from `MovieDetailResponse` / `LibraryEntry` (`tmdb_id`, `title`, `year`, `poster_url`, `watch_count`) with zero backend schema changes.
2. **Interactive `♥ Favorite` & Cache Sync (`MovieDetailDrawer.tsx`, `useMovieDetailInspector.ts`)**:
   - Allow toggling `is_favorite` directly inside `MovieDetailDrawer`, updating the open drawer state and reconciling with the library feed + `movieDetailCache`.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests and Playwright E2E + `@axe-core/playwright` assertions verify behavioral invariants and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. Users can log a rewatch or toggle Favorite in one tap from `MovieDetailDrawer` (including Poster Wall and Analytics) and launch `LogWatchModal` directly from `RewatchPickBanner`.
2. Vitest, Playwright E2E, and SpecOps invariants pass with `web/package-lock.json` untouched.
