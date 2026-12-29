---
id: '0171'
title: "Modularize src/analytics into sub-packages and decompose drilldown"
status: Complete
created: 2026-12-28
completed: 2026-12-28
persona: Robin
target_bc: analytics
dependencies:
  - TASK-0169
governing_adrs:
  - ADR-0002
  - ADR-0007
  - ADR-0009
governing_prds:
  - PRD-0018
governing_stories:
  - US-0171
prs:
  - '#297'
---

# TASK-0171: Modularize src/analytics into sub-packages and decompose drilldown

## Summary
Organize the 24-file `src/analytics/` package into cohesive feature sub-packages and eliminate the largest near-400-line file (`drilldown.py`):

1. **Sub-Package Layout (`src/analytics/{dashboard,drilldown,wrapped}/`)**:
   - Keep `domain.py`, `dimensions.py`, `loader.py`, `router.py`, and `__init__.py` at `src/analytics/`.
   - Move dashboard, drilldown, and wrapped modules into `src/analytics/dashboard/`, `src/analytics/drilldown/`, and `src/analytics/wrapped/`.
2. **Drilldown Decomposition**:
   - Extract `aggregation.py` from `src/analytics/drilldown/report.py` so every module stays well below the 400-line proactive warning threshold.
3. **Mutation & Docs Sync**:
   - Update imports across `src/` and `tests/`, update `[tool.mutmut] only_mutate` in `pyproject.toml`, and update `docs/explanation/architecture-and-polyrepo-boundaries.md`.

## Verification Scope
- `export_openapi.py --check`, canonical preflight, `uv run mutmut run && uv run platform-ci mutation-gate --min-score 80` (verifying `platform-ci v0.6.1` CLI parity), Playwright E2E, and `build-docs`.

## Generative Property Invariants & Mutation Testing Scope
- Maintain `>=80%` `mutmut` kill score on `analytics.domain`, `analytics.dimensions`, and `analytics.drilldown.aggregation` (if added to `only_mutate`).

## Definition of Done
1. `src/analytics/` is cleanly organized into `dashboard/`, `drilldown/`, and `wrapped/` with all files `<400` lines and `mutation-gate >=80%` passing.
