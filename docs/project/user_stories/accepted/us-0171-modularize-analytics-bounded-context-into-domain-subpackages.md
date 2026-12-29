---
id: US-0171
title: "Modularize analytics bounded context into domain sub-packages"
status: Accepted
created: 2026-12-28
persona: Dev
governing_prd: PRD-0018
feature_id: FEAT-ANLY-171
---

# US-0171: Modularize analytics bounded context into domain sub-packages

**As** Dev,
**I want** `src/analytics/` organized into `dashboard/`, `drilldown/`, and `wrapped/` sub-packages with `drilldown/report.py` decomposed below 260 lines,
**So that** each analytics projection stays focused, well below file-length warnings, and easy to navigate.

## Acceptance Criteria

```gherkin
Feature: Modular Analytics Sub-Packages

  Scenario: src/analytics sub-packages satisfy invariants, tests, and mutation gate
    Given src/analytics is organized into dashboard/, drilldown/, and wrapped/
    When platform-ci invariants --all, mypy, pytest, and mutmut run
    Then zero DDD purity, BC DAG, or file-length warnings occur and mutation-gate passes >=80%
```
