---
id: '0001'
title: "Initial Architecture Spike and System Foundation"
status: Complete
prs:
  - "#3"
created: 2026-12-20
persona: Dev
target_bc: core
dependencies: []
governing_adrs:
  - ADR-0001
  - ADR-0002
  - ADR-0013
  - ADR-0014
  - ADR-0020
  - ADR-0024
governing_prds:
  - PRD-0006
  - PRD-0007
governing_stories:
  - US-0008
  - US-0009
---

# TASK-0001: Initial Architecture Spike and System Foundation

## Summary
Establish Python 3.13 + uv workspace (`pyproject.toml` + `uv.lock` pinning `identity-client` via Git SHA), `src/core` (`Settings` + SSM overlay + safety guard, async SQLAlchemy 2.0 + `prepare_async_database_url`, RFC 7807 errors, `OwnerId`), `src/composition` (`/healthz`, `X-Request-ID`), `lambda_handler.py`, Alembic `0001`, `scripts/dev.py` (`up`, `doctor --json`), `scripts/ci_invariants.py`, `compose.dev.yml`, and PostgreSQL 16 CI.

## Mutation & Property Scope
`src/core/owner.py`, `src/core/database.py` (Hypothesis properties + >=80% Mutmut kill score).

## Definition of Done
1. `uv lock --check`, `ruff`, `mypy`, `pip-audit`, and `spec-ops health` pass with 0 violations.
2. Alembic `upgrade head` / `downgrade base` / `upgrade head` passes on SQLite and PostgreSQL 16.
3. Hypothesis property tests cover `prepare_async_database_url` and `OwnerId`; `scripts/dev.py doctor --json` passes.
4. All source files strictly under 500 lines (target <350 lines).
