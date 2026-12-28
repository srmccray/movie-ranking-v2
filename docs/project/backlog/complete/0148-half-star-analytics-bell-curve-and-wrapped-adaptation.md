---
id: '0148'
title: "Upgrade Analytics 10-bucket half-star Bell Curve, Calibration, drilldowns, and Wrapped"
status: Complete
prs: ["#248"]
created: 2026-12-27
persona: Sam
target_bc: analytics
dependencies:
  - TASK-0146
  - TASK-0147
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0007
  - ADR-0009
  - ADR-0026
  - ADR-0030
governing_prds:
  - PRD-0003
governing_stories:
  - US-0148
---

# TASK-0148: Upgrade Analytics 10-bucket half-star Bell Curve, Calibration, drilldowns, and Wrapped

## Summary
Adapt Analytics and Wrapped calculations and SVG charts for `0.5–5.0` half-star ratings:

1. **Domain (`src/analytics/domain.py`, `src/analytics/drilldown_matchers.py`, `src/analytics/wrapped_chapters.py`)**:
   - Expand `compute_rating_distribution` to 10 half-star buckets (`0.5` through `5.0`).
   - Accept half-star strings (`"4.5"`, `"0.5"`, `"4"`) in `kind == "rating"` drilldown matching.
   - Update `compute_duds_chapter` (`<= 1.0` / `<= 2.0` fallback) and `compute_hot_takes_chapter` formatting (`{rating:g}★`).
2. **10-Bucket Bell Curve UI (`web/src/components/AnalyticsRhythmAndBellCurve.tsx`, `web/src/styles/analytics.css`)**:
   - Generalize `buildBellCurveGeometry` and `buildBellCurvePaths` to 10 buckets (`viewBox="0 0 1000 100"`) with responsive 10-column bar/label alignment on desktop and mobile.

## Generative Property Invariants & Mutation Testing Scope
- `src/analytics/domain.py`, `src/analytics/drilldown_matchers.py`, and `src/analytics/wrapped_chapters.py` verified via Hypothesis `@given` and `mutmut` (`>=80%` kill score).

## Definition of Done
1. 10-bucket Rating Bell Curve, half-star drilldowns, and Wrapped thresholds pass backend, Vitest, Playwright E2E, and `mutmut >=80%`.
