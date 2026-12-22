---
id: '0031'
title: "UI usability, baseline alignment & Log-Watch Modal ergonomics pass"
status: Complete
prs:
  - "#51"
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

# TASK-0031: UI usability, baseline alignment & Log-Watch Modal ergonomics pass

## Summary
Perform a focused usability and alignment pass across the web UI with the locked **Option A** Log-Watch Modal UX:
1. **Option A — Sleek Search Bar -> Focused Log-Watch Modal / Mobile Bottom Sheet**: Keep the top composer as a clean single-line `"Log a movie..."` search bar at rest; selecting a movie from autocomplete opens a focused `480px` Log-Watch Modal (`role="dialog"`, mobile bottom sheet on `<768px`, `Escape`/backdrop close, focus restoration) framing the `2:3` poster, stars, watch date, `+ Add details`, and `Save Watch` without pushing the watched feed down or leaving wide-card horizontal dead space.
2. **Fix Baseline Alignment & Control Sizing**: Remove the stray `.field-row` `margin-bottom: 12px` offset inside flex-end rows (which pushed `+ Add details` and `Save Watch` 12px below rating/date) and standardize `--control-height: 40px` across inputs, `<select>`, star rating rows, and buttons.
3. **Restrained Card Action Hierarchy**: Tone down idle `Delete` buttons on `MovieCard` to a quiet ghost/muted trigger until hover or `Confirm Delete`. *(Library filter/search decluttering is tracked separately in `TASK-0036`.)*

## Mutation & Property Scope
Frontend Vitest specs (`InlineAddMoviePanel`, `CinemaUiAndOptimistic`) plus Playwright desktop (`1440x900`) & mobile (`390x844`) modal/alignment and `@axe-core/playwright` WCAG 2.1 AA checks.

## Definition of Done
1. Selecting a movie from `InlineAddMoviePanel` opens the accessible `480px` Log-Watch Modal (mobile bottom sheet on `<768px`) with 2-tap quick-save and zero feed layout shift.
2. Rating, watch date, `+ Add details`, and `Save Watch` share a uniform `40px` control baseline with zero stray margin offsets.
3. Quiet idle `MovieCard` `Delete` styling passes Vitest, Playwright, and `@axe-core/playwright` with 0 serious or critical violations.
