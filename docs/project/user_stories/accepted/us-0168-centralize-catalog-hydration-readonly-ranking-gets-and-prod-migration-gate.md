---
id: US-0168
title: "Centralize catalog hydration, read-only ranking GETs, and production migration gate"
status: Accepted
created: 2026-12-28
persona: Robin
governing_prd: PRD-0017
feature_id: FEAT-CATL-168
---

# US-0168: Centralize catalog hydration, read-only ranking GETs, and production migration gate

**As** Robin,
**I want** movie hydration centralized in `catalog`, steady-state ranking `GET` endpoints to avoid no-op DB commits, and `v1-migration` disabled by default in production,
**So that** routers stay thin, Neon Postgres avoids unnecessary write transactions, and production attack surface is minimal.

## Acceptance Criteria

```gherkin
Feature: Catalog Hydration, Read-Only Ranking GETs, and Production Migration Gate

  Scenario: Steady-state GET /api/v1/library/rankings* performs zero write commits
    Given all owner watched movies are already seeded in movie_ranks
    When GET /api/v1/library/rankings or GET /api/v1/library/rankings/next-duel is called
    Then the response returns 200 OK without flushing or committing rank mutations

  Scenario: v1-migration routes are disabled by default in production
    Given Settings with app_env="production" and enable_v1_migration unset
    When a client calls POST /api/v1/imports/v1-migration
    Then the application responds with HTTP 404 Not Found
```
