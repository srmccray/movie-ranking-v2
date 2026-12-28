---
id: '0155'
title: "Rename, merge, and delete people and tags transactionally across Movies and Watchlist"
status: Accepted
created: 2026-12-27
persona: "Sam"
target_bc: "library"
feature: "FEAT-LIBR-155"
governing_prd: "PRD-0015"
scenarios:
  - "Renaming or deleting a companion, recommender, or tag updates all matching watches and watchlist entries atomically"
---

# US-0155 — Rename, merge, and delete people and tags transactionally across Movies and Watchlist

## Governing PRD
- [`PRD-0015: Personal Data Vault Export and Vocabulary Hygiene`](../../product/accepted/prd-0015-personal-data-vault-and-vocabulary-hygiene.md)

## User Story

**As a** Sam,
**I want** a Manage People & Tags flyout in the Account menu to rename, merge, or delete tokens across both Movies and Watchlist,
**So that** spelling typos or duplicate tags can be cleaned up in one click without manual row-by-row editing.

## Acceptance Criteria

```gherkin
Scenario: Renaming or deleting a companion, recommender, or tag updates all matching watches and watchlist entries atomically
  Given tokens used across watch_events, library_entries, and watchlist_entries
  When renaming "alice" to "Alice" or deleting an unused tag via the Vocabulary Manager
  Then all matching entries update atomically without duplicate tokens and reflect the new counts immediately
```
