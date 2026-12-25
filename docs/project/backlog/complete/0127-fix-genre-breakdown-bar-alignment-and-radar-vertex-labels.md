---
id: '0127'
title: "Fix Genre Breakdown bar-track column alignment and Science Fiction radar vertex positioning"
status: Complete
prs:
  - "#194"
created: 2026-12-24
persona: Quinn
target_bc: web
dependencies:
  - TASK-0022
  - TASK-0106
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0003
governing_stories:
  - US-0127
---

# TASK-0127: Fix Genre Breakdown bar-track column alignment and Science Fiction radar vertex positioning

## Summary
Fix both alignment issues triggered by `"Science Fiction"` in `GenreRadarChart` (`<400` lines/file; `<300` lines/CSS; `web/package-lock.json` untouched):

1. **Uniform Bar-Track Columns (`analytics_cards.css`)**:
   - Update `.genre-bar-btn` from `minmax(90px, auto) 1fr auto` to `122px minmax(64px, 1fr) 76px` with single-line ellipsis on the label and `tabular-nums` right-aligned meta so every `.bar-track` shares exact left/right edges.
2. **Outward Quadrant Anchoring + `"Sci-Fi"` Radar Alias (`genreRadar.ts`, `GenreRadarChart.tsx`, `analytics.css`)**:
   - Add `formatRadarAxisLabel(name)` (`"Science Fiction"` -> `"Sci-Fi"`) for compact radar vertex display while preserving `"Inspect Science Fiction films"` `aria-label`, `<title>`, `sr-only` table, and bottom bar labels.
   - Anchor `.genre-radar-label` outward by quadrant (`is-pos-top`, `is-pos-bottom`, `is-pos-left`, `is-pos-right`) and preserve matching quadrant translates on `.is-interactive:not(:disabled):active` (`TASK-0106`).

## Generative Property Invariants & Mutation Testing Scope
Vitest unit & component tests (`GenreRadarChart.test.tsx`, `Milestone16UxFixes.test.tsx`) verify `formatRadarAxisLabel`, quadrant classes, and preserved `Science Fiction` accessible labels; zero backend domain modules mutated.

## Definition of Done
1. Every `.genre-bar-btn` track starts/ends on the same vertical line and `"Sci-Fi"` anchors cleanly outside the radar hexagon with zero active-press jump.
2. All files stay `<400` lines (`<300` lines/CSS), `web/package-lock.json` is untouched, and Vitest, Playwright E2E, and SpecOps invariants pass.
