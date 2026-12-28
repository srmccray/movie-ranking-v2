---
id: '0137'
title: "Watchlist navigation, contextual mobile + Add CTA, inline composer, and detailed feed"
status: Complete
prs:
  - "#224"
created: 2026-12-27
persona: Quinn
target_bc: web
dependencies:
  - TASK-0136
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0013
governing_stories:
  - US-0137
---

# TASK-0137: Watchlist navigation, contextual mobile + Add CTA, inline composer, and detailed feed

## Summary
Add the `Watchlist` top-level tab, contextual mobile `+ Add` CTA, inline `"Add to Watchlist"` composer, and Detailed Feed (`<400` lines/file; `<300` lines/CSS; lockfiles untouched):

1. **Navigation & API Client (`App.tsx`, `constants.ts`, `TopNavBar.tsx`, `BottomNav.tsx`, `api/client.ts`, `cinema.css`)**:
   - Add `"watchlist"` to `NavTabKey` (`Movies | Watchlist | Analytics | Wrapped`) and responsive 5-item `BottomNav` switching its accent CTA to `+ Add` (focusing the Watchlist search input) when on `Watchlist`.
2. **Inline Composer & Detailed Feed (`InlineAddWatchlistPanel.tsx`, `AddWatchlistModal.tsx`, `WatchlistView.tsx`, `WatchlistCard.tsx`, `useWatchlistFeed.ts`)**:
   - `MovieAutocomplete` showing `On Watchlist` and `Watched {n}x` badges (guarding already-watched selections and pre-filling `+1 Recommender` on existing Watchlist items).
   - Expanded `Recommended Date`, `Recommended By`, `Tags`, and `Notes` fields, alphabetical pills, inline edit/delete, and 1-tap `+ Log Watch` transitioning recommendations to watched.

## Generative Property Invariants & Mutation Testing Scope
- Vitest + Testing Library suite covering navigation, contextual mobile CTA, `On Watchlist` / `Watched` autocomplete handling, composer save/merge, and Detailed Feed actions; no backend domain changes.

## Definition of Done
1. `Watchlist` tab, inline composer, and Detailed Feed render cleanly on desktop and mobile with full Vitest coverage.
2. `npm --prefix web run lint`, `typecheck`, `test`, and SpecOps preflight pass.
