---
id: '0141'
title: "Watchlist Playwright E2E BDD, WCAG AA axe suite, and Diataxis documentation refresh"
status: Complete
created: 2026-12-27
prs:
  - "#230"
persona: Robin
target_bc: web
dependencies:
  - TASK-0139
  - TASK-0140
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0006
  - ADR-0022
governing_prds:
  - PRD-0013
governing_stories:
  - US-0141
---

# TASK-0141: Watchlist Playwright E2E BDD, WCAG AA axe suite, and Diataxis documentation refresh

## Summary
Verify the complete Watchlist & Top Recommenders user journey in a real browser with WCAG 2.1 AA accessibility audits and synchronize Diataxis documentation (`<400` lines/file; lockfiles untouched):

1. **Playwright E2E & Axe Suite (`web/e2e/watchlist.spec.ts`)**:
   - Test adding a movie to Watchlist with `recommended_by`, `tags`, and `notes`, merging `+1 Recommender`, filtering (`Unwatched` / `Watched` / `All`, genre, recommender, tag), `Pick a Watch`, switching to `Compact List` & `Poster Wall`, logging a watch on `Movies` and confirming Watchlist auto-marks it watched, and jumping from Analytics `Top Recommenders` via `Open in Watchlist →` with zero `@axe-core/playwright` violations.
2. **Diataxis Documentation & README (`README.md`, `docs/reference/api-endpoints.md`, `docs/how-to/`)**:
   - Document Watchlist endpoints, derived watched lifecycle, and Analytics recommender drilldowns, and verify `platform-ci build-docs` compiles cleanly.

## Generative Property Invariants & Mutation Testing Scope
- Playwright E2E + `@axe-core/playwright` WCAG AA suite and `platform-ci build-docs` verification; no backend domain changes.

## Definition of Done
1. `npm --prefix web run test:e2e` and `platform-ci build-docs` pass cleanly.
2. Full preflight passes across Python, Web, Infra, and SpecOps gates.
