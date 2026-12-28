---
id: '0158'
title: "Head-to-head duel pair, record/skip, manual reorder, and scoped leaderboard API endpoints"
status: Complete
prs:
  - "#264"
created: 2026-12-27
persona: Sam
target_bc: library
dependencies:
  - TASK-0157
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0007
  - ADR-0030
governing_prds:
  - PRD-0016
governing_stories:
  - US-0158
---

# TASK-0158: Head-to-head duel pair, record/skip, manual reorder, and scoped leaderboard API endpoints

## Summary
Expose standalone head-to-head ranking endpoints under `/api/v1/library/rankings`:

1. **Repository & Router (`src/library/ranking_repository.py`, `ranking_schemas.py`, `ranking_router.py`)**:
   - `GET /api/v1/library/rankings` (scoped by `scope=all|year|genre_id` with contiguous `#1..#N` rank numbering within scope).
   - `GET /api/v1/library/rankings/next-duel` (respecting excluded/skipped pairs in session).
   - `POST /api/v1/library/rankings/duels` (`winner_movie_id`, `loser_movie_id`, or `skipped=true`).
   - `PATCH /api/v1/library/rankings/{movie_id}` (manual rank move) & `POST /api/v1/library/rankings/seed` (auto-seed unranked movies by rating tier).
2. Regenerate `web/openapi.json` and `web/src/api/schema.generated.ts`.

## Generative Property Invariants & Mutation Testing Scope
- Frontdoor API integration tests covering duel convergence, skip, reorder, and scope filters.

## Definition of Done
1. All ranking endpoints and generated TypeScript OpenAPI types pass full preflight cleanly without touching `POST /watches`.
