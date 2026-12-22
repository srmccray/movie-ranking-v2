---
id: '0047'
title: "Fix Rating Bell Curve invisible non-mode bars (--accent-hover bug), redesign baseline histogram + SVG curve overlay, and guard CSS var() tokens"
status: Complete
prs:
  - "#73"
created: 2026-12-21
persona: Quinn
target_bc: web
dependencies:
  - TASK-0038
  - TASK-0041
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0003
  - PRD-0009
governing_stories:
  - US-0048
---

# TASK-0047: Fix Rating Bell Curve invisible non-mode bars (--accent-hover bug), redesign baseline histogram + SVG curve overlay, and guard CSS var() tokens

## Summary
Fix a two-part rendering bug in the Analytics **Rating Bell Curve** card (`web/src/styles/analytics_bento.css` & `web/src/components/AnalyticsRhythmAndBellCurve.tsx`):
1. **CSS IACVT Silent Failure (`analytics_bento.css:84`)**: `.bell-fill` referenced `var(--accent-hover)` instead of `var(--accent-primary-hover)` / `var(--accent-solid)`, making the entire `linear-gradient(...)` invalid at computed-value time (`transparent`) so `1★`, `2★`, `4★`, and `5★` bars were completely invisible while only `.bell-fill.is-mode` rendered.
2. **Bell-Curve Silhouette Redesign (`AnalyticsRhythmAndBellCurve.tsx`)**: Remove the heavy opaque full-height `.bell-track` boxes that masked the curve silhouette; instead render baseline-anchored proportional histogram bars (`1★–5★`) with counts positioned directly above each bar peak, plus a zero-dependency smooth SVG spline/Bezier curve & soft area fill connecting the 5 bucket peaks.
3. **CSS Token Invariant Guard (`scripts/ci_invariants.py`)**: Add a static stylesheet check failing CI if any `var(--...)` in `web/src/styles/*.css` is undefined, alongside Vitest/Playwright assertions verifying computed bar backgrounds and SVG curve rendering in Dark & Light modes.

## Generative Property Invariants & Mutation Testing Scope
- **Static CSS Token Invariant**: Every `var(--token)` in `web/src/styles/*.css` must resolve to a defined custom property, enforced by `scripts/ci_invariants.py` and verified with unit + Hypothesis `@given(...)` property tests in `tests/test_ci_css_invariants.py`.
- **Bell-Curve Geometry Invariants**: `buildBellCurveGeometry` produces monotonically bounded `[0, 100]` height percentages and overshoot-free cubic Bezier segments across all non-negative bucket counts.
- **INVEST & Modularity**: Scoped strictly to `scripts/ci_invariants.py`, `tests/test_ci_css_invariants.py`, `AnalyticsRhythmAndBellCurve.tsx`, `analytics_bento.css`, and frontend/E2E test suites (`<400` lines per file).

## Definition of Done
1. All non-zero `1★`–`5★` buckets render visible baseline-anchored proportional bars with peak-aligned counts and a smooth overlaid bell-curve SVG path in both Dark and Light themes.
2. `scripts/ci_invariants.py --all` enforces zero undefined `var(--...)` references across `web/src/styles/*.css`.
3. All `pytest`, Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps health checks pass cleanly.
