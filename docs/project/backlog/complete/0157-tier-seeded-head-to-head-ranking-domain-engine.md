---
id: '0157'
title: "Pure tier-seeded head-to-head ranking domain engine, Alembic schema, and Hypothesis/Mutmut tests"
status: Complete
prs:
  - "#263"
created: 2026-12-27
persona: Sam
target_bc: library
dependencies:
  - TASK-0156
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0007
  - ADR-0009
  - ADR-0030
governing_prds:
  - PRD-0016
governing_stories:
  - US-0157
---

# TASK-0157: Pure tier-seeded head-to-head ranking domain engine, Alembic schema, and Hypothesis/Mutmut tests

## Summary
Build the pure domain model and database persistence for standalone Head-to-Head Movie Ranking inside `library`:

1. **Pure Engine (`src/library/ranking_domain.py`)**: Tier-seeded binary-insertion comparison planner (`select_next_duel_pair`, `apply_duel_outcome`, `reorder_ranked_movie`, `normalize_rank_positions`) guaranteeing contiguous `1..N` ordering with zero duplicate or skipped ranks.
2. **Schema (`src/library/ranking_models.py`, `alembic/versions/0011_*.py`)**: Persist `movie_ranks` (`owner_id`, `movie_id`, `rank_position`, `duel_wins`, `duel_losses`, `updated_at`) and `movie_duels` history cleanly decoupled from `watch_events`.

## Generative Property Invariants & Mutation Testing Scope
- `src/library/ranking_domain.py` added to `[tool.mutmut] only_mutate`, verified with Hypothesis `@given` and `>=80%` `mutmut` kill score.

## Definition of Done
1. Pure ranking engine, Alembic `0011` migration, Hypothesis properties, and `mutmut >=80%` pass cleanly.
