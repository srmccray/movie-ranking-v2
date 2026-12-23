---
id: '0083'
title: "Unify backend test fixtures (LocalIssuer auth client, Python 3.13+ async BDD runner, Hypothesis strategies) and split 388L drilldown properties"
status: Complete
prs: ["#134"]
created: 2026-12-22
persona: Dev
target_bc: core
dependencies:
  - TASK-0075
  - TASK-0076
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0006
  - ADR-0022
governing_prds:
  - PRD-0007
governing_stories:
  - US-0083
---

# TASK-0083: Unify backend test fixtures (LocalIssuer auth client, Python 3.13+ async BDD runner, Hypothesis strategies) and split 388L drilldown properties

## Summary
1. **Split Near-Limit File & Remove Duplicate Tests**: Split `tests/test_analytics_drilldown_properties.py` (388L) into `tests/test_analytics_drilldown_properties.py` (~175L) and `tests/test_analytics_drilldown_matchers.py` (~175L, updating `[tool.mutmut]` test selection in `pyproject.toml`); remove 50 lines of verbatim duplicate pure-domain tests from `tests/test_watch_enrichment.py`.
2. **Centralize Auth Client & Async BDD Runner (`tests/conftest.py`)**: Provide shared `issuer`, `auth_app`, `auth_client` (with `try ... finally: await app.state.engine.dispose()`), and `auth_headers_for` replacing 11 copy-pasted setups; replace all 23 deprecated `asyncio.get_event_loop().run_until_complete(...)` calls across `test_bdd_*.py` with a Python 3.13+ `run_async` helper.
3. **Unified Full-Fidelity Hypothesis Strategies**: Extract `tests/analytics_strategies.py` so every analytics and wrapped property suite tests all canonical sample fields (`watched_with`, `budget`, `revenue`, `tags`, `would_not_rewatch`).

## Definition of Done
1. Every file in `tests/` stays `<320` lines, zero `asyncio.get_event_loop()` calls remain, and `uv run pytest` passes 100%.
