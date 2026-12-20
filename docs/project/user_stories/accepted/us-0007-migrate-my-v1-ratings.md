---
id: '0007'
title: "Migrate my v1 ratings"
status: Accepted
created: 2026-12-20
persona: "Sam"
target_bc: "imports"
feature: "FEAT-IMPO-07"
governing_prd: "PRD-0005"
scenarios:
  - "Import creates all v1 ratings"
  - "Counts and checksums match"
  - "Re-running import changes nothing"
---

# US-0007 — Migrate my v1 ratings

## Governing PRD
- [`PRD-0005: v1 Ratings Migration`](../../product/accepted/prd-0005-v1-ratings-migration.md)

## User Story

**As a** Sam,
**I want** to "Migrate my v1 ratings",
**So that** the imports context delivers the PRD outcome through its public frontdoor.

## Acceptance Criteria

```gherkin
Scenario: Import creates all v1 ratings
  Given a v1 export file of N rankings
  When I submit it to the import API
  Then my library contains N initial `WatchEvent` rows with `watched_at` equal to each original `rated_at`
```

```gherkin
Scenario: Counts and checksums match
  Given a completed migration
  When I request the migration verification report
  Then movie count, ranking count and checksum equal the export manifest
```

```gherkin
Scenario: Re-running import changes nothing
  Given a completed migration
  When I submit the same export again
  Then no rows are added or modified
```
