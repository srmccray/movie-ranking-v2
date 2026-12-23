---
id: '0075'
title: "Decouple catalog-library boundary, retire legacy entry routes, unify write repository, and optimize feed and import queries"
status: Accepted
created: 2026-12-22
persona: "Robin"
target_bc: "library"
feature: "FEAT-LIBR-75"
governing_prd: "PRD-0002"
scenarios:
  - "Catalog context has zero imports from library and BC DAG direction is enforced"
  - "Legacy entry-level library routes are retired while watch feed, detail drawer, bulk edit, and rewatch pick pass via repository"
  - "Watch feed, rewatch pick, and v1 batch imports execute without full-table Python scans or N+1 query loops"
---

# US-0075 — Decouple catalog-library boundary, retire legacy entry routes, unify write repository, and optimize feed and import queries

## Governing PRD
- [`PRD-0002: Watch Log and Ratings`](../../product/accepted/prd-0002-watch-log-and-ratings.md)

## User Story

**As a** Robin,
**I want** `catalog` decoupled from `library`, superseded legacy `/api/v1/library` entry routes retired, all writes routed through `LibraryEntryAggregate` and `library/repository.py`, and feed/import queries optimized,
**So that** bounded-context boundaries stay clean, files stay well below 400 lines, and database roundtrips stay minimal.

## Acceptance Criteria

```gherkin
Scenario: Catalog context has zero imports from library and BC DAG direction is enforced
  Given the bounded-context dependency checker inspects src/catalog/
  When checking all AST imports across src/
  Then catalog has zero imports from library and movie search overlays library status via a composition-wired port

Scenario: Legacy entry-level library routes are retired while watch feed, detail drawer, bulk edit, and rewatch pick pass via repository
  Given a signed-in user interacts with watch logs, bulk edits, movie detail drawer, and delete watch
  When calling retired /api/v1/library, /api/v1/library/{entry_id} routes vs active /api/v1/library/watches and /api/v1/library/movies/{movie_id}
  Then retired routes are absent from the OpenAPI spec and all active mutations flow through library/repository.py

Scenario: Watch feed, rewatch pick, and v1 batch imports execute without full-table Python scans or N+1 query loops
  Given an owner with many watches filters the feed, picks a rewatch, or imports a v1 bundle
  When executing queries.py and v1_migration_router.py
  Then watch_number uses SQL windowing, rewatch pick uses SQL NOT EXISTS, and v1 migration prefetches movies and entries in bulk
```
