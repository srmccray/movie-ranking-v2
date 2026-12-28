---
id: '0154'
title: "Export full watched library, watch events, and watchlist as JSON or CSV"
status: Accepted
created: 2026-12-27
persona: "Sam"
target_bc: "library"
feature: "FEAT-LIBR-154"
governing_prd: "PRD-0015"
scenarios:
  - "Owner downloads complete library and watchlist backup in JSON or CSV format from Account menu"
---

# US-0154 — Export full watched library, watch events, and watchlist as JSON or CSV

## Governing PRD
- [`PRD-0015: Personal Data Vault Export and Vocabulary Hygiene`](../../product/accepted/prd-0015-personal-data-vault-and-vocabulary-hygiene.md)

## User Story

**As a** Sam,
**I want** to download a complete JSON or CSV backup of my watched movies, watch events, and watchlist recommendations from the Account menu,
**So that** my personal movie history stays portable and permanently owned by me.

## Acceptance Criteria

```gherkin
Scenario: Owner downloads complete library and watchlist backup in JSON or CSV format from Account menu
  Given an authenticated owner with watched movies and watchlist recommendations
  When requesting GET /api/v1/library/export?format=json or ?format=csv or clicking Export in the Account popover
  Then downloadable backups include all half-star ratings, platforms, standout aspects, undated flags, companions, tags, notes, and watchlist entries
```
