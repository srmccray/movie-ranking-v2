---
id: '0026'
title: "Responsive cinema UI and mobile UX revamp"
status: Proposed
created: 2026-12-21
persona: Quinn
target_bc: web
dependencies:
  - TASK-0025
governing_adrs:
  - ADR-0017
  - ADR-0022
  - ADR-0026
governing_prds:
  - PRD-0011
governing_stories:
  - US-0031
---

# TASK-0026: Responsive cinema UI and mobile UX revamp

## Summary
Refresh the React/Vite design system into an OLED cinema dark theme (`#0b0d12` / `#131722` surfaces, tabular numerals, fixed `2:3` shimmer lazy-loaded poster containers), add a thumb-zone mobile (`<768px`) bottom navigation bar (`Movies`, `Analytics`, `Wrapped`, `+ Log`) with `>=44px` touch targets, refine desktop (`>=1024px`) multi-column poster/feed layout, and convert inline rating/favorite/detail edits to optimistic UI updates with zero full-list reload flash.

## Mutation & Property Scope
Playwright E2E + `@axe-core/playwright` WCAG 2.1 AA verification across `390x844` mobile and `1440x900` desktop viewports (`web/e2e/app.spec.ts`), plus `prefers-reduced-motion` checks.

## Definition of Done
1. Mobile (`390x844`) renders thumb-zone bottom nav with `>=44px` targets and zero horizontal overflow; desktop (`1440x900`) renders multi-column cinema layout.
2. Inline rating and `♥` favorite mutations update optimistically without flashing an empty or loading grid.
3. `@axe-core/playwright` reports 0 serious or critical violations across all views and viewports.
