---
id: '0029'
title: "Streamline tracked watch formats to theater, home, and airplane"
status: Complete
prs:
  - "#48"
created: 2026-12-21
persona: Sam
target_bc: library
dependencies:
  - TASK-0025
  - TASK-0028
governing_adrs:
  - ADR-0013
  - ADR-0025
  - ADR-0026
governing_prds:
  - PRD-0010
governing_stories:
  - US-0033
---

# TASK-0029: Streamline tracked watch formats to theater, home, and airplane

## Summary
Narrow `VALID_WATCH_FORMATS` in `src/library/domain.py` and the regenerated OpenAPI schema/types (`web/openapi.json`, `web/src/api/schema.generated.ts`) to `("theater", "home", "airplane")` (removing `imax` and `streaming`), add Alembic migration `0005` normalizing any previously stored `imax` rows to `theater` and `streaming` rows to `home` in `watch_events`, update `WATCH_FORMATS` in `web/src/components/WatchEnrichmentFields.tsx` (and any format display/filter controls), and update Hypothesis, Mutmut (`>=80%`), `pytest-bdd`, Vitest, and Playwright suites.

## Mutation & Property Scope
Pure `watch_format` validator in `src/library/domain.py` with Hypothesis `@given(...)` property tests and `>=80%` Mutmut kill score, plus `pytest-bdd` and Playwright E2E checks.

## Definition of Done
1. `VALID_WATCH_FORMATS` and API validation strictly accept only `theater`, `home`, `airplane`, or `null` (returning `422` for `imax` and `streaming`).
2. Alembic `0005` cleanly migrates any existing `imax` -> `theater` and `streaming` -> `home` rows in `watch_events`.
3. Web quick-add (`+ Add details`), inline edit, detail drawer, and Wrapped format breakdown reflect only `theater`, `home`, and `airplane`.
