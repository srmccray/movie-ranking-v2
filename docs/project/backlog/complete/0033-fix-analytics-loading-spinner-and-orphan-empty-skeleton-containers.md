---
id: '0033'
title: "Fix Analytics loading state duplicate spinner & empty skeleton containers"
status: Complete
prs:
  - "#49"
created: 2026-12-21
persona: Quinn
target_bc: web
dependencies:
  - TASK-0017
  - TASK-0026
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0009
governing_stories:
  - US-0037
---

# TASK-0033: Fix Analytics loading state duplicate spinner & empty skeleton containers

## Summary
Fix the awkward Analytics loading state in `web/src/components/AnalyticsView.tsx` (lines 39–51), which currently renders a full-width `<LoadingSpinner />` card followed immediately by `<div className="card-grid"><div className="skeleton" /><div className="skeleton" /></div>`—producing two empty `96px` placeholder boxes in a 3-column grid (that look like broken empty containers, especially under `prefers-reduced-motion`). Replace it with a single cohesive centered `.loading-state-card` matching `YearInReviewView.tsx`, and audit `LibraryView.tsx`'s initial loading state for the same stacked spinner + blank boxes pattern.

## Mutation & Property Scope
Frontend Vitest specs (`AnalyticsView` / `LibraryView` loading states) and Playwright loading-state verification (`@axe-core/playwright` WCAG 2.1 AA clean).

## Definition of Done
1. `AnalyticsView` renders a single clean `.loading-state-card` while pending with zero empty `.skeleton` containers stacked beneath it.
2. `LibraryView` initial loading state is consistent and free of awkward half-empty skeleton grids.
3. Vitest, Vite build, and Playwright + Axe checks pass cleanly.
