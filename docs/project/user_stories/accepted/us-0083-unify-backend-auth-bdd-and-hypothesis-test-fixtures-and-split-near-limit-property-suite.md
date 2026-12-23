---
id: '0083'
title: "Unify backend auth, BDD, and Hypothesis test fixtures and split near-limit drilldown property suite"
status: Accepted
created: 2026-12-22
persona: "Dev"
target_bc: "core"
feature: "FEAT-TEST-83"
governing_prd: "PRD-0007"
scenarios:
  - "test_analytics_drilldown_properties.py splits cleanly under 200 lines per file and duplicate enrichment domain tests are removed"
  - "conftest.py provides shared LocalIssuer, async auth_client with finally engine disposal, and Python 3.13+ run_async helper"
  - "tests/analytics_strategies.py provides full-fidelity Hypothesis sample generators across all analytics and wrapped property suites"
---

# US-0083 — Unify backend auth, BDD, and Hypothesis test fixtures and split near-limit drilldown property suite

## Governing PRD
- [`PRD-0007: Guardrails, Preflight and AI Evaluation`](../../product/accepted/prd-0007-guardrails--preflight-and-ai-evaluation.md)

## User Story

**As a** Dev,
**I want** duplicated `LocalIssuer` HTTP client setups, deprecated `asyncio.get_event_loop()` calls, and partial Hypothesis sample strategies unified into `tests/conftest.py` and `tests/analytics_strategies.py`, and the 388-line drilldown property test file split cleanly,
**So that** backend tests never approach the 400-line ceiling, engines never leak on failure, and property tests cover all domain fields.

## Acceptance Criteria

```gherkin
Scenario: test_analytics_drilldown_properties.py splits cleanly under 200 lines per file and duplicate enrichment domain tests are removed
  Given tests/test_analytics_drilldown_properties.py (388 lines) and tests/test_watch_enrichment.py
  When organizing drilldown invariant tests vs matcher boundary tests and updating mutmut test selection
  Then both drilldown test files stay under 200 lines and duplicate pure-domain tests in test_watch_enrichment.py are removed

Scenario: conftest.py provides shared LocalIssuer, async auth_client with finally engine disposal, and Python 3.13+ run_async helper
  Given the 11 backend API test modules and 5 async BDD suites
  When creating test clients and executing async step functions
  Then tests use shared conftest fixtures with guaranteed finally engine disposal and zero deprecated asyncio.get_event_loop() calls

Scenario: tests/analytics_strategies.py provides full-fidelity Hypothesis sample generators across all analytics and wrapped property suites
  Given analytics dashboard, companions/scale, drilldown, and wrapped property tests
  When generating randomized watch samples
  Then all suites draw from shared full-fidelity strategies covering watched_with, budget, revenue, tags, and would_not_rewatch
```
