---
id: '0006'
title: "Import Prime Video history"
status: Accepted
created: 2026-12-20
persona: "Sam"
target_bc: "imports"
feature: "FEAT-IMPO-06"
governing_prd: "PRD-0004"
scenarios:
  - "CSV rows are proposed as matches"
  - "Skipped rows are not added"
  - "Re-import adds no duplicates"
---

# US-0006 — Import Prime Video history

## Governing PRD
- [`PRD-0004: Amazon Prime Watch-History Import`](../../product/accepted/prd-0004-amazon-prime-watch-history-import.md)

## User Story

**As a** Sam,
**I want** to "Import Prime Video history",
**So that** the imports context delivers the PRD outcome through its public frontdoor.

## Acceptance Criteria

```gherkin
Scenario: CSV rows are proposed as matches
  Given a sample Prime Video CSV with watch dates
  When I upload it
  Then each row is returned with a proposed TMDB match and preserved watch date
```

```gherkin
Scenario: Skipped rows are not added
  Given proposed matches
  When I skip one and add the rest
  Then the skipped movie is absent from my library
```

```gherkin
Scenario: Re-import adds no duplicates
  Given a completed import
  When I upload the same CSV again
  Then my library count is unchanged
```
