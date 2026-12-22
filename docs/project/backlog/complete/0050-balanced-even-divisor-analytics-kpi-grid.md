---
id: '0050'
title: "Fix Analytics 6-KPI strip 5+1 orphan wrap with explicit 6x1 -> 3x2 -> 2x3 even-divisor responsive breakpoints"
status: Complete
prs:
  - "#76"
created: 2026-12-21
persona: Quinn
target_bc: web
dependencies:
  - TASK-0041
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0003
  - PRD-0011
governing_stories:
  - US-0051
---

# TASK-0050: Fix Analytics 6-KPI strip 5+1 orphan wrap with explicit 6x1 -> 3x2 -> 2x3 even-divisor responsive breakpoints

## Summary
Fix the `5 + 1` orphan wrap on the Analytics 6-KPI hero strip caused by `repeat(auto-fit, minmax(150px, 1fr))` requiring `960px` (`6 × 150px + 5 × 12px`) inside `.app-shell`'s `928px` inner width (`web/src/styles/analytics_bento.css`):

1. **Even-Divisor Responsive Grid (`web/src/styles/analytics_bento.css`)**:
   - Replace `auto-fit` on `.analytics-kpi-grid` with explicit divisor breakpoints:
     - Desktop (`>= 860px`): `grid-template-columns: repeat(6, minmax(0, 1fr))` (`6×1`) with compact horizontal card padding (`12px 14px`) and `1.4rem` KPI value typography so all 6 tiles sit on one clean row without clipping or horizontal overflow.
     - Tablet (`520px–859px`): `grid-template-columns: repeat(3, minmax(0, 1fr))` (`3×2`).
     - Mobile (`< 520px`): `grid-template-columns: repeat(2, minmax(0, 1fr))` (`2×3`).
2. **Responsive Geometry Verification**:
   - Add Playwright E2E bounding-box assertions verifying `6×1` on desktop (`1024px`), `3×2` on tablet (`720px`), and `2×3` on mobile (`390px`) with zero horizontal overflow.

## Generative Property Invariants & Mutation Testing Scope
- **Responsive Geometry Invariants**: `.analytics-kpi-grid` renders `6×1` on desktop (`>=860px`), `3×2` on tablet (`520px–859px`), and `2×3` on mobile (`<520px`) with zero orphan rows and zero horizontal overflow (`scrollWidth <= clientWidth`).
- **INVEST & Modularity**: Thin CSS + Playwright geometry slice (`<400` lines per file).

## Definition of Done
1. `.analytics-kpi-grid` renders `6×1` on desktop (`>= 860px`), `3×2` on tablet (`520px–859px`), and `2×3` on mobile (`< 520px`) with zero orphan rows or horizontal overflow.
2. All files stay `<400` lines and pass Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants cleanly.
