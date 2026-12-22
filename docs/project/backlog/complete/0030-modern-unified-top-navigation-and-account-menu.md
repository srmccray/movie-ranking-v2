---
id: '0030'
title: "Modern unified top navigation bar & compact account menu"
status: Complete
prs:
  - "#50"
created: 2026-12-21
persona: Quinn
target_bc: web
dependencies:
  - TASK-0026
  - TASK-0028
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0011
governing_stories:
  - US-0034
---

# TASK-0030: Modern unified top navigation bar & compact account menu

## Summary
Replace the dated two-row stacked header (`Movie Ranking` + raw email subtitle + full-size `Sign Out` button above a horizontal rule + separate `.btn` tab strip) with a unified `56–60px` cinema top bar: left brand lockup, centered segmented pill/indicator navigation (`Movies`, `Analytics`, `Wrapped`) on desktop (`>=768px`), and a compact right-hand account pill/avatar trigger with accessible popover (`Sign Out` + profile info) while keeping `BottomNav` active on mobile (`<768px`).

## Mutation & Property Scope
Frontend component tests (`web/src/__tests__/App.test.tsx`) plus Playwright desktop (`1440x900`) and mobile (`390x844`) responsive + `@axe-core/playwright` WCAG 2.1 AA checks.

## Definition of Done
1. Desktop renders a single unified top bar (`<=64px` tall) with integrated navigation and compact account popover without raw email clutter under the H1.
2. Mobile (`390x844`) keeps the top bar compact, preserves `BottomNav` thumb-zone navigation, and has zero horizontal overflow.
3. All keyboard navigation, focus rings, and `@axe-core/playwright` WCAG 2.1 AA checks pass with 0 serious or critical violations.
