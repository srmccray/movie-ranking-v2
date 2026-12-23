---
id: '0085'
title: "Synchronize DDD purity and mutmut domain scopes, score suspicious mutants, and expand local CI gates"
status: Accepted
created: 2026-12-22
persona: "Robin"
target_bc: "core"
feature: "FEAT-GUARD-85"
governing_prd: "PRD-0007"
scenarios:
  - "DDD purity and mutmut only_mutate share one canonical pure-domain module list including dashboard_sections.py and achieve >= 80% kill score"
  - "check_mutation_score.py counts suspicious mutants in total_scored with thorough unit and property tests"
  - "ci_invariants.py extends secret scanning to web/ and infra/, runs fast OpenAPI drift check, and reuses script helpers"
---

# US-0085 — Synchronize DDD purity and mutmut domain scopes, score suspicious mutants, and expand local CI gates

## Governing PRD
- [`PRD-0007: Guardrails, Preflight and AI Evaluation`](../../product/accepted/prd-0007-guardrails--preflight-and-ai-evaluation.md)

## User Story

**As a** Robin,
**I want** `check_ddd_purity` and `[tool.mutmut] only_mutate` synchronized on one canonical domain list (including `dashboard_sections.py`), `suspicious` mutants scored honestly, and `ci_invariants.py` expanded to `web/`/`infra/` secrets and OpenAPI drift,
**So that** no pure domain module silently escapes DDD purity checks or mutation testing.

## Acceptance Criteria

```gherkin
Scenario: DDD purity and mutmut only_mutate share one canonical pure-domain module list including dashboard_sections.py and achieve >= 80% kill score
  Given pure domain modules including src/analytics/dashboard_sections.py, dashboard.py, models.py, dimensions.py, and core/time.py
  When running ci_invariants.py --all and mutmut run + check_mutation_score.py --min-score 80
  Then both tools read from the synchronized list and the suite attains >= 80% mutant kill score

Scenario: check_mutation_score.py counts suspicious mutants in total_scored with thorough unit and property tests
  Given mutmut results containing killed, survived, timeout, and suspicious mutants
  When compute_mutation_score evaluates the score
  Then suspicious mutants are counted in total_scored as non-killed and tests/test_mutation_gate.py verifies CLI flags and edge cases

Scenario: ci_invariants.py extends secret scanning to web/ and infra/, runs fast OpenAPI drift check, and reuses script helpers
  Given scripts/ci_invariants.py and helper scripts
  When running uv run python scripts/ci_invariants.py --all
  Then secret scanning covers web/ and infra/, YAML frontmatter uses specops_guard.parse_frontmatter, OpenAPI drift is checked locally, and SSM/Alembic helpers are deduplicated
```
