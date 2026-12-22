---
id: '0055'
title: "Switch to a Pattern A Compact List view for rapid single-click star, favorite, date, format, companion, and tag editing"
status: Accepted
created: 2026-12-22
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-55"
governing_prd: "PRD-0011"
scenarios:
  - "Switching to Compact List renders dense rows with zero-ceremony inline edits and resets to Detailed Feed on reload"
  - "Expanding row enrichment details edits tags, companions, One & Done, and notes in place and adapts cleanly on mobile"
---

# US-0055 — Switch to a Pattern A Compact List view for rapid single-click star, favorite, date, format, companion, and tag editing

## Governing PRD
- [`PRD-0011: Responsive Cinema UI and Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Sam,
**I want** a **Compact List** view mode alongside Detailed Feed and Poster Wall where each watched row exposes 1-click `1–5 ★` ratings, `♥` favorites, auto-saving inline watch dates, and a 1-click viewing format selector (`Home` / `Theater` / `Airplane`)—plus a compact expandable drawer for tags, companions, One & Done, and notes—
**So that** I can scan and update many watches rapidly without tall card padding or extra `Save Date` confirmation steps.

## Acceptance Criteria

```gherkin
Scenario: Switching to Compact List renders dense rows with zero-ceremony inline edits and resets to Detailed Feed on reload
  Given an authenticated user is viewing the Movies library
  When the user switches the Library view mode to Compact List
  Then dense ~52px rows render each watch's micro-poster, title, 1-click star rating, favorite heart toggle, auto-saving date input, and 1-click format selector committing PATCH /api/v1/library/watches/{watch_id} optimistically in place, and reloading the page resets to Detailed Feed
```

```gherkin
Scenario: Expanding row enrichment details edits tags, companions, One & Done, and notes in place and adapts cleanly on mobile
  Given an authenticated user is in Compact List view mode
  When the user clicks a row's details expand control or resizes to a 390px mobile viewport
  Then WatchEnrichmentFields opens inline with Pattern A quick-tap chips and type-ahead comboboxes without full-grid reload, and mobile viewports render 2-line stacked rows with >=44px touch targets and zero horizontal overflow
```
