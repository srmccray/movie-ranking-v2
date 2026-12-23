---
id: '0103'
title: "Prevent CompactWatchRow saving spinner and Delete confirmation from wrapping controls onto a second row"
status: Accepted
created: 2026-12-23
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-103"
governing_prd: "PRD-0010"
scenarios:
  - "Saving a rating, favorite, date, or format in CompactWatchRow shows an icon-only spinner in the film meta area without wrapping controls"
  - "Desktop viewports >= 860px keep CompactWatchRow controls single-line while truncating long titles"
---

# US-0103 — Prevent CompactWatchRow saving spinner and Delete confirmation from wrapping controls onto a second row

## Governing PRD
- [`PRD-0010: Low-Friction Watch Enrichment, Tags & Favorites`](../../product/accepted/prd-0010-low-friction-watch-enrichment-tags-and-favorites.md)

## User Story

**As a** Sam,
**I want** `CompactWatchRow` to display an icon-only saving spinner in the flexible film title area and keep desktop controls on one non-wrapping row,
**So that** inline edits and delete confirmations never shove the control strip onto a second line.

## Acceptance Criteria

```gherkin
Scenario: Saving a rating, favorite, date, or format in CompactWatchRow shows an icon-only spinner in the film meta area without wrapping controls
  Given Sam is viewing movies in Compact List mode
  When Sam clicks a star, favorite toggle, date, or format chip and a PATCH request is in flight
  Then LoadingSpinner renders icon-only inside .compact-row-film with screen-reader status text while .compact-row-controls width stays unchanged

Scenario: Desktop viewports >= 860px keep CompactWatchRow controls single-line while truncating long titles
  Given a desktop viewport >= 860px
  When a watch row has a long movie title or enters Confirm Delete state
  Then .compact-row-main remains flex-wrap nowrap and truncates the title instead of wrapping controls
```
