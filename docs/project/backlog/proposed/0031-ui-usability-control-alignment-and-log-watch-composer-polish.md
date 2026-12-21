---
id: '0031'
title: "UI usability, baseline alignment & Log-a-Movie composer ergonomics pass"
status: Proposed
created: 2026-12-21
persona: Quinn
target_bc: web
dependencies:
  - TASK-0026
  - TASK-0030
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0011
governing_stories:
  - US-0035
---

# TASK-0031: UI usability, baseline alignment & Log-a-Movie composer ergonomics pass

## Summary
Perform a focused usability and alignment pass across the web UI:
1. **Fix Baseline Alignment & Control Sizing**: Remove the stray `.field-row` `margin-bottom: 12px` offset inside flex-end rows (which pushed `+ Add details` and `Save Watch` 12px below the rating/date inputs) and standardize `--control-height: 40px` across inputs, `<select>`, star rating rows, and buttons.
2. **Post-Selection `Log a Movie` Ergonomics (Design Decision Pending Refinement)**: Eliminate the wide-card horizontal dead space after selecting a movie from autocomplete:
   - **Option A (Recommended)**: Sleek single-line search bar at rest that opens a focused `480px` Log-Watch Modal (mobile bottom sheet) upon selecting a movie (zero feed layout shift, zero horizontal dead space, `Escape`/backdrop close, 2-tap save preserved).
   - **Option B**: Compact 2-column inline card clustering controls directly beneath the movie title.
3. **Filter Bar & Card Action Hierarchy**: Visually group `LibraryFilterBar` (search + selects separate from toggles and `Pick a Rewatch`) and tone down idle `Delete` buttons on `MovieCard` to a quiet ghost/muted trigger until hover or confirmation.

## Mutation & Property Scope
Frontend Vitest specs (`InlineAddMoviePanel`, `LibrarySearchAndDrawer`, `CinemaUiAndOptimistic`) plus Playwright desktop (`1440x900`) & mobile (`390x844`) layout/alignment and `@axe-core/playwright` WCAG 2.1 AA checks.

## Definition of Done
1. Rating, watch date, `+ Add details`, and `Save Watch` align cleanly on a uniform `40px` control baseline with zero stray margin offsets or wide-card dead space.
2. Selected post-pick composer UX (Modal/Sheet vs. Compact Inline) is cleanly implemented, keyboard-accessible, and passes all 2-tap logging flows.
3. `LibraryFilterBar` grouping and quiet idle `MovieCard` `Delete` styling pass Vitest, Playwright, and `@axe-core/playwright` with 0 serious or critical violations.
