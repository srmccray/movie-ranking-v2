---
id: '0052'
title: "Harden analytics drill-down and library vocabulary property tests to exceed 80% mutmut threshold"
status: Complete
prs:
  - "#80"
created: 2026-12-22
persona: Morgan
target_bc: analytics
dependencies:
  - TASK-0048
  - TASK-0051
governing_adrs:
  - ADR-0007
governing_prds:
  - PRD-0003
  - PRD-0010
governing_stories:
  - US-0049
  - US-0052
---

# TASK-0052: Harden analytics drill-down and library vocabulary property tests to exceed 80% mutmut threshold

## Summary
Strengthen deterministic boundary, tiebreaker, rounding, and edge-case assertions in `tests/test_analytics_drilldown_properties.py` and `tests/test_library_properties.py` so `src/analytics/drilldown.py`, `src/library/domain.py`, and the 9-module `mutmut` suite all meet or exceed the ADR-0009 `>= 80%` mutation kill score without modifying production code.

## Generative Property Invariants & Mutation Testing Scope
- **Analytics Drill-Down (`src/analytics/drilldown.py`)**: Pin `_parse_genre_target`, `_parse_decade_target` (`year >= 1880` boundary), case-insensitive whitespace-trimmed `director`/`cast`/`tag` matching, multi-watch `latest_rating`/`poster_url`/`is_favorite`/2-decimal rounding, all 4 `items.sort` tiebreakers, and `rolling_12m`/`year` scope delegation.
- **Library Domain (`src/library/domain.py`)**: Pin `normalize_watched_with` whitespace collapsing, case-insensitive deduplication, length/count `ValueError` bounds, and `aggregate_vocabulary` frequency tiebreakers.
- **Target**: `>= 80%` mutant kill score on `analytics.drilldown`, `library.domain`, and the full `[tool.mutmut]` domain suite.

## Definition of Done
1. `analytics.drilldown`, `library.domain`, and the full 9-module `mutmut` run each achieve `>= 80%` kill score via `scripts/check_mutation_score.py --min-score 80`.
2. `ci_invariants.py --all`, `ruff`, `pytest`, and `specops_guard.py --verify-pr` pass cleanly.
