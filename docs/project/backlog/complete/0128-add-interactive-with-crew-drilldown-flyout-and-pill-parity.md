---
id: '0128'
title: "Add interactive With Crew drilldown flyout and Viewing Companions split-pill visual parity"
status: Complete
prs:
  - "#195"
created: 2026-12-24
persona: Sam
target_bc: analytics
dependencies:
  - TASK-0063
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0007
  - ADR-0009
governing_prds:
  - PRD-0003
governing_stories:
  - US-0128
---

# TASK-0128: Add interactive With Crew drilldown flyout and Viewing Companions split-pill visual parity

## Summary
Make the `"With Crew"` pill in Viewing Companions interactive and visually consistent with `"Solo"` (`<400` lines/file; `<300` lines/CSS; lockfiles untouched):

1. **Backend `__crew__` Drilldown Matcher (`src/analytics/drilldown_matchers.py`)**:
   - Support `value == "__crew__"` under `kind == "companion"`, returning all scoped watches with non-empty `watched_with` labeled `"With Crew"`.
2. **Frontend Split-Pill Button & Filter Guard (`AnalyticsCompanionsAndScale.tsx`, `drilldownFilters.ts`, `analytics_cards.css`)**:
   - Render `With Crew · {crew_watches} ({crew_avg_rating} ★)` as a clickable `badge tag-pill-btn companion-split-pill` `<button>` when `crew_watches > 0`, unify `.companion-split-pill` typography across button and zero-count `<span>` states, and exclude `"__crew__"` alongside `"__solo__"` in `canDrilldownOpenInMovies`.
   - Document `companion=__solo__`/`__crew__` in `docs/reference/api-endpoints.md` if applicable.

## Generative Property Invariants & Mutation Testing Scope
- **Hypothesis (`tests/test_analytics_drilldown_properties.py`, `test_analytics_drilldown_matchers.py`)**: Disjoint partition invariant (`__solo__ ∪ __crew__ == scoped`, zero overlap) across arbitrary watch samples.
- **Mutmut**: `uv run mutmut run && uv run platform-ci mutation-gate --min-score 80` on `src/analytics/drilldown_matchers.py`.

## Definition of Done
1. Clicking `With Crew` opens the `"With Crew"` drilldown flyout and both split pills share identical sizing/typography.
2. Hypothesis, API drilldown, Vitest, Mutmut (`>=80%`), and full preflight gates pass.
