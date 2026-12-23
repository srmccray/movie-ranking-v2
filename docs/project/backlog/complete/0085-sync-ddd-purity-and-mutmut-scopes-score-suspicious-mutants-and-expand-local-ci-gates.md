---
id: '0085'
title: "Sync DDD purity & mutmut scopes (dashboard_sections.py), score suspicious mutants, and expand local CI gates"
status: Complete
prs: ["#134"]
created: 2026-12-22
persona: Robin
target_bc: core
dependencies:
  - TASK-0083
governing_adrs:
  - ADR-0004
  - ADR-0007
  - ADR-0012
  - ADR-0024
governing_prds:
  - PRD-0007
governing_stories:
  - US-0085
---

# TASK-0085: Sync DDD purity & mutmut scopes (dashboard_sections.py), score suspicious mutants, and expand local CI gates

## Summary
1. **Sync DDD Purity & `mutmut` Scope**: Drive `[tool.mutmut] only_mutate` (`pyproject.toml`) and `check_ddd_purity` (`scripts/ci_invariants.py`) from a single canonical pure-domain module list (adding previously omitted `dashboard_sections.py`, `dashboard.py`, `models.py`, `dimensions.py`, `core/time.py`) and verify `>= 80%` mutation kill score across all modules.
2. **Score `suspicious` Mutants**: Count `suspicious` in `total_scored` inside `scripts/check_mutation_score.py` and expand `tests/test_mutation_gate.py` with property & CLI flag tests.
3. **Expand Local Gates & Deduplicate Script Helpers**: Extend `ci_invariants.py` secret scanning to `web/` & `infra/`, reuse `specops_guard.parse_frontmatter`, run fast OpenAPI drift verification locally, and unify SSM / Alembic helpers across `scripts/`.

## Definition of Done
1. `mutmut` + `check_mutation_score.py --min-score 80` and `ci_invariants.py --all` pass cleanly with synchronized domain module scopes.
