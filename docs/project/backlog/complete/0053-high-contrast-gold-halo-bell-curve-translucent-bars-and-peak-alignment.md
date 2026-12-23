---
id: '0053'
title: "Improve Rating Bell Curve line distinction with Option A translucent glass bars, Cinema Gold (--star-gold) dual-stroke halo curve, circular peak dots, and exact 1:1 bar-top alignment"
status: Complete
completed: 2026-12-22
prs:
  - "#84"
created: 2026-12-22
persona: Quinn
target_bc: web
dependencies:
  - TASK-0047
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0003
  - PRD-0009
governing_stories:
  - US-0053
---

# TASK-0053: Improve Rating Bell Curve line distinction with Option A translucent glass bars, Cinema Gold (--star-gold) dual-stroke halo curve, circular peak dots, and exact 1:1 bar-top alignment

## Summary
Upgrade the Analytics **Rating Bell Curve** card (`web/src/styles/tokens.css`, `web/src/styles/analytics_bento.css`, and `web/src/components/AnalyticsRhythmAndBellCurve.tsx`) so the curve stands out sharply from the histogram bars and aligns cleanly to every bar peak:

1. **1:1 Bar-Top Coordinate Alignment & Label Clearance (`AnalyticsRhythmAndBellCurve.tsx`, `analytics_bento.css`)**:
   - Decouple the `.bell-count` headroom (`24px` band above the plot) from the fixed `96px` bar-plot height matched `1:1` to the `96px` `.bell-curve-svg` (`y = 100 - heightPct`), so `100%` bar height is not compressed by flexbox and the curve never slices through count numbers (e.g., `"25"`) or dips below shorter bar tops.
2. **Smooth Outer Edge Tails (`0 -> 500`)**:
   - Taper `linePath` and `areaPath` smoothly from `(0, 100)` into `1★` `(50, y0)` and from `5★` `(450, y4)` to `(500, 100)` so `.bell-curve-area` never creates a vertical seam cutting `1★` and `5★` in half.
3. **Option A Translucent Bars + Cinema Gold (`--star-gold`) Dual-Stroke Knockout Halo + Circular Peak Dots (`tokens.css`, `analytics_bento.css`, `AnalyticsRhythmAndBellCurve.tsx`)**:
   - Define Dark & Light semantic tokens in `tokens.css` (`--bell-bar-top`, `--bell-bar-bottom`, `--bell-bar-border`, `--bell-mode-top`, `--bell-mode-bottom`, `--bell-mode-border`, `--bell-area-fill`) for `~48–55%` translucent glass histogram bars with crisp `1px` top/side borders.
   - Render `.bell-curve-halo` (`stroke: var(--bg-surface); stroke-width: 5.5; vector-effect: non-scaling-stroke`) beneath `.bell-curve-line` (`stroke: var(--star-gold); stroke-width: 2.75; vector-effect: non-scaling-stroke`).
   - Render non-distorted `1:1` circular peak vertex dots (`.bell-peak-dot` anchored on top-center of non-zero bars so `preserveAspectRatio="none"` on the SVG never stretches dots into ovals).
4. **Verification Scope**:
   - Vitest geometry specs (`AnalyticsBento.test.tsx`), Playwright E2E bounding-box & contrast checks (verifying `.bell-count` sits strictly above `.bell-fill` / `.bell-peak-dot` and Dark/Light `@axe-core/playwright` passes), and `scripts/ci_invariants.py --all` CSS token check.

## Generative Property Invariants & Mutation Testing Scope
Vitest geometry assertions on `buildBellCurveGeometry` (bounding `[0, 100]` coordinates, `0 -> 500` outer tails), Playwright bounding-box & Dark/Light WCAG AA checks, and `scripts/ci_invariants.py --all` CSS custom property verification.

## Definition of Done
1. Rating Bell Curve renders Option A translucent glass bars, Cinema Gold (`--star-gold`) dual-stroke halo curve, non-distorted circular peak vertex dots, smooth outer tails (`0..500`), and exact `1:1` bar-top alignment with `.bell-count` labels cleanly above the curve in Dark & Light modes.
2. All `pytest`, Vitest, Playwright E2E, `@axe-core/playwright`, and `scripts/ci_invariants.py --all` checks pass cleanly.
