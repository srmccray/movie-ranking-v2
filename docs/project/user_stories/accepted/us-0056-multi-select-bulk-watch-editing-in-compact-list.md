---
id: '0056'
title: "Select multiple watches in Compact List to batch-apply viewing format, tags, companions, or favorite status via a sticky Bulk Action Bar"
status: Accepted
created: 2026-12-22
persona: "Sam"
target_bc: "library"
feature: "FEAT-LIBR-56"
governing_prd: "PRD-0010"
scenarios:
  - "Transactional PATCH /api/v1/library/watches/bulk atomically merges tags and companions and updates format or favorite status across owner watches"
  - "Selecting multiple rows in Compact List reveals a sticky Bulk Action Bar that batch-updates feed rows and clears selection"
---

# US-0056 — Select multiple watches in Compact List to batch-apply viewing format, tags, companions, or favorite status via a sticky Bulk Action Bar

## Governing PRD
- [`PRD-0010: Low-Friction Watch Enrichment, Tags, and Favorites`](../../product/accepted/prd-0010-low-friction-watch-enrichment-tags-and-favorites.md)

## User Story

**As a** Sam,
**I want** row selection checkboxes (including Shift+Click range selection) and a sticky **Bulk Action Bar** in Compact List backed by a transactional `PATCH /api/v1/library/watches/bulk` endpoint,
**So that** I can backfill viewing format (`Home` / `Theater` / `Airplane`), tags, companions, or favorite status across dozens of watches in one action.

## Acceptance Criteria

```gherkin
Scenario: Transactional PATCH /api/v1/library/watches/bulk atomically merges tags and companions and updates format or favorite status across owner watches
  Given an authenticated owner Sam has multiple logged watches (including rewatches of the same film) and another user Bob has his own watches
  When Sam submits PATCH /api/v1/library/watches/bulk with watch_ids, watch_format, add_tags, add_watched_with, and is_favorite
  Then Sam's targeted watches and shared LibraryEntry records are updated atomically with normalized merged tags and companions, Bob's watches remain untouched (owner-scoped), and non-existent or foreign watch_ids are rejected cleanly
```

```gherkin
Scenario: Selecting multiple rows in Compact List reveals a sticky Bulk Action Bar that batch-updates feed rows and clears selection
  Given an authenticated user is in Compact List view with loaded watch rows
  When the user checks two or more watch rows (or uses Select all loaded / Shift+Click) and applies a batch format, tag, companion, or favorite action
  Then the sticky Bulk Action Bar sends PATCH /api/v1/library/watches/bulk, reconciles all updated watch tiles in place without losing scroll position, refreshes the vocabulary cache, and clears the selection
```
