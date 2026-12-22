---
id: '0057'
title: "Display tags and Watched with companion pills sorted alphabetically on Detailed Feed watch cards and detail views"
status: Accepted
created: 2026-12-22
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-57"
governing_prd: "PRD-0010"
scenarios:
  - "Watch cards render tag pills and companion pills sorted alphabetically (case-insensitive) on initial load and immediately after inline edits"
---

# US-0057 — Display tags and Watched with companion pills sorted alphabetically on Detailed Feed watch cards and detail views

## Governing PRD
- [`PRD-0010: Low-Friction Watch Enrichment, Tags, and Favorites`](../../product/accepted/prd-0010-low-friction-watch-enrichment-tags-and-favorites.md)

## User Story

**As a** Sam,
**I want** `#tag` pills and `👤` `"Watched with"` companion pills on Detailed Feed watch cards (and across detail drawer / compact list views) to be displayed in alphabetical (`A–Z`, case-insensitive) order,
**So that** scanning who I watched a film with or how it is tagged is predictable and tidy regardless of the order I entered them.

## Acceptance Criteria

```gherkin
Scenario: Watch cards render tag pills and companion pills sorted alphabetically (case-insensitive) on initial load and immediately after inline edits
  Given a watch tile has companions such as ["Zoe", "Alice", "bob"] and tags such as ["thriller", "action", "date-night"]
  When the watch card renders in Detailed Feed (or MovieDetailDrawer) on initial load or immediately after saving inline edits
  Then companion pills display in alphabetical order ("Alice", "bob", "Zoe") and tag pills display in alphabetical order ("#action", "#date-night", "#thriller")
```
