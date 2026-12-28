---
id: '0149'
title: "Above-the-fold Format/Favorite/Companions composer and direct Recommended by attribution on watch log/edit"
status: Complete
prs: ["#249"]
created: 2026-12-27
persona: Sam
target_bc: web
dependencies:
  - TASK-0147
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0017
  - ADR-0026
  - ADR-0030
governing_prds:
  - PRD-0010
governing_stories:
  - US-0149
---

# TASK-0149: Above-the-fold Format/Favorite/Companions composer and direct Recommended by attribution on watch log/edit

## Summary
Eliminate silent Home/Solo defaults and let Sam credit recommenders directly during post-watch logging or editing:

1. **Direct Recommender Provenance API (`src/library/schemas.py`, `src/library/watchlist_repository.py`, `src/library/repository.py`, `src/library/queries.py`, `src/library/router.py`)**:
   - Add optional `recommended_by` to `LogWatchRequestDTO` and `EditWatchRequestDTO` and include `recommended_by` on `WatchTileDTO` and `LibraryEntryDTO`.
   - Sync provided recommenders into `WatchlistEntryModel` so `Top Recommenders` analytics stay accurate even when a movie was watched without pre-adding to Watchlist.
   - Regenerate `web/openapi.json` and `web/src/api/schema.generated.ts`.
2. **Above-the-Fold Composer (`web/src/components/LogWatchModal.tsx`, `web/src/components/WatchEnrichmentFields.tsx`, `web/src/hooks/useLogWatchComposer.ts`, `web/src/components/WatchlistView.tsx`)**:
   - Surface `Format` (`Theater | Home | Airplane`), `♥ Favorite`, and top frequent `👤 Watched with` quick chips above the fold in `LogWatchModal`.
   - Offer a 1-tap `Watched with [Recommender]?` chip when logging from a Watchlist item and add `Recommended by` inside `WatchEnrichmentFields`.

## Generative Property Invariants & Mutation Testing Scope
- API frontdoor tests for direct recommender provenance + Vitest + Playwright E2E WCAG AA checks.

## Definition of Done
1. `Format`, `Favorite`, and quick companion chips render above the fold in `LogWatchModal`; `Recommended by` syncs directly on watch log/edit.
2. Full preflight passes with all files `<400` lines.
