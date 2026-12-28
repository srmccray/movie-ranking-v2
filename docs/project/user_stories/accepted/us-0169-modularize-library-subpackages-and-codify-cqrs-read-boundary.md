---
id: US-0169
title: "Modularize library sub-packages and codify CQRS read boundary"
status: Accepted
created: 2026-12-28
persona: Robin
governing_prd: PRD-0017
feature_id: FEAT-LIBR-169
---

# US-0169: Modularize library sub-packages and codify CQRS read boundary

**As** Robin,
**I want** `src/library/` organized into `watches/`, `watchlist/`, `rankings/`, and `vault/` sub-packages and `analytics/loader.py` documented in ADR-0014,
**So that** each sub-domain has clear module boundaries, passes `platform-ci` DAG/purity/mutmut checks, and remains easy to navigate.

## Acceptance Criteria

```gherkin
Feature: Modular Library Sub-Packages and Documented CQRS Read Boundary

  Scenario: src/library sub-packages satisfy DDD purity, BC DAG, and >=80% mutmut kill score
    Given src/library/ is organized into watches/, watchlist/, rankings/, and vault/ sub-packages
    When platform-ci invariants --all, mypy, pytest, and mutmut run against library domain modules
    Then zero DDD purity or BC DAG errors occur and all 4 library domain modules achieve >=80% kill score
```
