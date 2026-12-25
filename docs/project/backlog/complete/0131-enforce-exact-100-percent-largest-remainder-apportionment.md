---
id: '0131'
title: "Enforce exact 100% Largest-Remainder percentage apportionment across Analytics and Wrapped breakdowns"
status: Complete
prs: ["#214"]
created: 2026-12-24
persona: Sam
target_bc: analytics
dependencies:
  - TASK-0040
  - TASK-0063
governing_adrs:
  - ADR-0002
  - ADR-0007
  - ADR-0009
governing_prds:
  - PRD-0003
governing_stories:
  - US-0131
---

# TASK-0131: Enforce exact 100% Largest-Remainder percentage apportionment across Analytics and Wrapped breakdowns

## Summary
Eliminate `99%` / `101%` percentage rounding drift across Analytics and Wrapped (`<400` lines/file; lockfiles untouched):

1. **Backend Largest-Remainder (Hamilton) Apportionment (`src/analytics/dimensions.py`, `dashboard_sections.py`, `dashboard_companions_scale.py`, `wrapped_chapters.py`)**:
   - Add a shared pure helper apportioning complete category partitions to `1` decimal place summing strictly to `100.0` while preserving positive percentages for non-zero counts.
2. **Frontend Whole-Integer Partition Formatter (`web/src/utils/`, Analytics & Wrapped components)**:
   - Replace independent `.toFixed(0)` / `Math.round` calls on complete percentage partitions (`Venue Formats`, `Runtime`, `Critic Calibration`, `Viewing Companions`, `Budget Scale`, `Wrapped Venues`, `Crew vs Solo`, `World Passport`) with a Largest-Remainder integer helper so displayed whole percentages always sum to `100%` (e.g., `65/66` + `1/66` renders `98%` + `2% = 100%`).

## Generative Property Invariants & Mutation Testing Scope
- **Hypothesis (`test_analytics_properties.py`)**: Sum of apportioned shares equals `100.0` (`100` integer) across all non-empty positive count vectors, with monotonicity and non-zero preservation.
- **Mutmut**: `uv run mutmut run && uv run platform-ci mutation-gate --min-score 80` on `src/analytics/dimensions.py`.

## Definition of Done
1. Complete percentage partitions in Analytics and Wrapped sum strictly to `100%` without `99%` or `101%` rounding drift.
2. Hypothesis, Vitest, Mutmut (`>=80%`), and SpecOps invariants pass cleanly.
