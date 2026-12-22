---
id: '0036'
title: "Progressive-disclosure library search, quick chips & advanced filter sheet"
status: Complete
prs:
  - "#52"
created: 2026-12-21
persona: Quinn
target_bc: web
dependencies:
  - TASK-0023
  - TASK-0031
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0011
governing_stories:
  - US-0039
---

# TASK-0036: Progressive-disclosure library search, quick chips & advanced filter sheet

## Summary
Redesign `LibraryFilterBar.tsx` from a crowded 9-control strip into a calm progressive-disclosure search and filter experience with the locked **Pattern A** UX:
- **Primary Row at Rest**: `[ Search titles, directors, cast... ]` + `1–2` instant single-tap quick chips (`♥ Favorites`, `4+ ★`) + `[ Filters (N) ]` trigger showing the active filter count badge.
- **Locked Pattern A — Focused Filter Modal (Desktop) / Bottom Sheet (Mobile)**: Clicking `Filters` opens an accessible `role="dialog"` modal on desktop (`>=768px`) / partial-height bottom sheet on mobile (`<768px`) with `Escape`/backdrop close, housing secondary facets (`Exact/Min Rating`, `Genre`, `Rewatches only`, `Hide One & Done`, `#Tag`) as tappable pill groups (replacing native `<select>` boxes) plus sticky `Reset` and `Show Results` footer actions—matching `TASK-0031`'s Log-Watch Modal.
- **Removable Active Filter Pills**: Render tokenized pills (`Genre: Sci-Fi ×`, `Hide One & Done ×`, `#comfort-movie ×`, `Clear all`) directly beneath the search row whenever `>=1` filter is active.
- **Action Separation**: Relocate `Pick a Rewatch` out of the filter input row into the section header action group beside View Mode / Sort controls.

## Mutation & Property Scope
Frontend Vitest (`web/src/__tests__/LibrarySearchAndDrawer.test.tsx`) plus Playwright desktop (`1440x900`) / mobile (`390x844`) E2E and `@axe-core/playwright` WCAG 2.1 AA checks.

## Definition of Done
1. Default toolbar at rest shows only search, `1–2` quick chips, and the `Filters` button (with `Pick a Rewatch` cleanly separated into the section header).
2. Clicking `Filters` opens the Pattern A Filter Modal / Mobile Bottom Sheet supporting all existing backend filters (`q`, `rating`, `min_rating`, `genre_id`, `rewatches_only`, `favorites_only`, `exclude_would_not_rewatch`, `tag`).
3. Active filters display as individually removable pills with `Clear all`, passing Vitest, Playwright mobile/desktop, and `@axe-core/playwright` with 0 serious or critical violations.
