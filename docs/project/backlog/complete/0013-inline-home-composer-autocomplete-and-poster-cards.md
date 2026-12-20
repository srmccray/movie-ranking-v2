---
id: '0013'
title: "Inline home composer, debounced autocomplete & visual poster cards"
status: Complete
prs:
  - "#14"
created: 2026-12-20
persona: Quinn
target_bc: web
dependencies:
  - TASK-0012
governing_adrs:
  - ADR-0006
  - ADR-0017
  - ADR-0022
governing_prds:
  - PRD-0002
  - PRD-0009
governing_stories:
  - US-0013
  - US-0014
  - US-0016
---

# TASK-0013: Inline home composer, debounced autocomplete & visual poster cards

## Summary
Replace the `+ Log Watch` modal and `Import` tab (`prime_router.py` + `ImportView.tsx`) with a clean two-tab (`Movies` | `Analytics`) experience. Place an always-visible `InlineAddMoviePanel` with debounced (`300ms`, `AbortController`) `MovieAutocomplete` search-as-you-type and accessible gold `StarRating` directly above `80x120` `PosterArtwork` `MovieCard` entries, backed by deterministic offline SVG posters in `FakeMovieMetadataAdapter` and verified with Vitest + Playwright/Axe WCAG 2.1 AA tests.

## Mutation & Property Scope
Frontend Vitest suite (`web/src/__tests__/App.test.tsx`), Playwright E2E + Axe WCAG 2.1 AA (`web/e2e/app.spec.ts`), and `src/imports/domain.py` Mutmut `>=80%`.

## Definition of Done
1. Prime CSV import routes and UI are removed cleanly with regenerated OpenAPI TS types.
2. Home page displays inline debounced poster autocomplete + star/date composer directly above visual poster cards.
3. Playwright + `@axe-core/playwright` E2E tests pass on desktop and mobile viewports with 0 WCAG AA violations.
