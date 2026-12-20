---
id: '0008'
title: "Viewing analytics backend slice"
status: Complete
prs:
  - "#6"
created: 2026-12-20
persona: Sam
target_bc: analytics
dependencies:
  - TASK-0007
governing_adrs:
  - ADR-0014
  - ADR-0018
  - ADR-0025
governing_prds:
  - PRD-0003
governing_stories:
  - US-0005
---

# TASK-0008: Viewing analytics backend slice

## Summary
Implement `src/analytics` pure aggregation domain (`src/analytics/domain.py`) and read endpoints (`/api/v1/analytics/activity`, `/genres`, `/ratings`, `/stats`) computed from `WatchEvent.watched_at`, capturing unique films, total watches/rewatches, genre counts, and `1–5` rating distribution.

## Mutation & Property Scope
`src/analytics/domain.py` (Hypothesis properties + >=80% Mutmut kill score).

## Definition of Done
1. Analytics match seeded `WatchEvent` history across rolling-year activity, genres, rating distribution, and rewatch totals.
2. Empty library returns well-formed zero-state payloads.
3. Hypothesis property tests cover `src/analytics/domain.py`; frontdoor `pytest-bdd` covers `US-0005`.
