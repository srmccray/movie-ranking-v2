---
id: '0017'
title: "Migrate v1 ratings with live TMDB enrichment"
status: Accepted
created: 2026-12-20
persona: "Sam"
target_bc: "imports"
feature: "FEAT-IMPO-17"
governing_prd: "PRD-0005"
scenarios:
  - "Exporter auto-selects the sole v1 user and flags or resolves manual rows"
  - "v1 migration re-pulls live TMDB metadata while preserving v1 ratings and dates"
  - "Migration CLI verifies count and SHA-256 parity after upload"
---

# US-0017 — Migrate v1 ratings with live TMDB enrichment

## Governing PRD
- [`PRD-0005: v1 Ratings Migration`](../../product/accepted/prd-0005-v1-ratings-migration.md)

## User Story

**As a** Sam,
**I want** a one-command v1-to-v2 migration that reads my v1 Neon database, re-pulls fresh TMDB movie stats on upload, and preserves my exact ratings and watch dates under my new v2 user,
**So that** my migrated library starts with complete metadata and verified parity.

## Acceptance Criteria

```gherkin
Scenario: Exporter auto-selects the sole v1 user and flags or resolves manual rows
  Given a v1 database containing a single user with rated movies
  When I run the migration exporter in dry-run mode
  Then it automatically selects that user, includes all rated movies, and resolves or reports any rows lacking a tmdb_id
```

```gherkin
Scenario: v1 migration re-pulls live TMDB metadata while preserving v1 ratings and dates
  Given a valid v1 export bundle
  When I submit it to the v1 migration API under my new v2 user
  Then each movie is enriched with fresh TMDB stats and credits while every WatchEvent keeps the exact v1 rating and rated_at timestamp
```

```gherkin
Scenario: Migration CLI verifies count and SHA-256 parity after upload
  Given a completed v1 migration apply run
  When the CLI queries the verification endpoint
  Then movie count, ranking count, and SHA-256 checksum match the export manifest
```
