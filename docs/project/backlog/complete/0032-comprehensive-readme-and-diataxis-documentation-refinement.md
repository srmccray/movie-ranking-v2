---
id: '0032'
title: "Comprehensive README and Diataxis documentation refinement"
status: Complete
prs:
  - "#54"
created: 2026-12-21
persona: Dev
target_bc: core
dependencies:
  - TASK-0019
  - TASK-0028
governing_adrs:
  - ADR-0001
  - ADR-0020
  - ADR-0024
governing_prds:
  - PRD-0006
governing_stories:
  - US-0036
---

# TASK-0032: Comprehensive README and Diataxis documentation refinement

## Summary
Perform a full audit and refresh of `README.md` and the Diataxis `docs/` tree (`docs/index.md`, `docs/tutorials/01-getting-started.md`, `docs/how-to/*`, `docs/reference/api-endpoints.md`, `docs/reference/cli.md`, `docs/explanation/*`, `docs/operating-manual.md`, `docs/contributing.md`) so every doc matches the live codebase after Milestones 6–8:
- Update `docs/reference/api-endpoints.md` with `/api/v1/library/watches`, `/api/v1/library/rewatch-pick`, `/api/v1/library/movies/{movie_id}`, watch enrichment fields (`notes`, `would_not_rewatch`, `watch_format`, `is_favorite`, `tags`), and `/api/v1/analytics/wrapped`.
- Refresh `README.md` with the live production deployment architecture (`https://movies.stephenmccray.com`, AWS Lambda ARM64 container, CloudFront/S3 OAC, Neon Postgres), feature summary, 2-minute local quickstart, and SpecOps guardrails.

## Mutation & Property Scope
Documentation and link integrity verified via `uv run python scripts/ci_invariants.py --all`, `uv run --project /Users/stephen/Projects/spec-ops spec-ops health`, and `uv run --project /Users/stephen/Projects/spec-ops spec-ops docs build` (where configured).

## Definition of Done
1. `README.md` and every file in `docs/` accurately reflect the live architecture, routes, CLI commands, and SpecOps workflow with zero stale v1 or pre-Milestone-6 references.
2. `scripts/ci_invariants.py --all` and `spec-ops health` pass cleanly with zero broken internal links.
