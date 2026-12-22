---
id: '0045'
title: "Start new movie logs with no stars preselected and Home as the default watch format"
status: Accepted
created: 2026-12-21
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-45"
governing_prd: "PRD-0010"
scenarios:
  - "Opening Log-Watch Modal starts with zero stars selected and requires an explicit 1-5 star choice before saving"
  - "New movie logs default watch_format to home even when + Add details is left collapsed"
---

# US-0045 — Start new movie logs with no stars preselected and Home as the default watch format

## Governing PRD
- [`PRD-0010: Low-Friction Watch Enrichment, Tags, and Favorites`](../../product/accepted/prd-0010-low-friction-watch-enrichment-tags-and-favorites.md)

## User Story

**As a** Sam,
**I want** the Log-Watch Modal to open with zero stars preselected and `Home` preselected as the default viewing format,
**So that** I always choose my rating intentionally instead of accidentally saving a 4-star default, and most home viewings are categorized automatically without extra taps.

## Acceptance Criteria

```gherkin
Scenario: Opening Log-Watch Modal starts with zero stars selected and requires an explicit 1-5 star choice before saving
  Given an authenticated user selects a movie from search to open LogWatchModal
  When the modal opens
  Then all five star radio buttons have aria-checked="false" (rating = 0) and Save Watch cannot submit until the user selects a 1-5 star rating
```

```gherkin
Scenario: New movie logs default watch_format to home even when + Add details is left collapsed
  Given an authenticated user opens LogWatchModal, selects a 1-5 star rating, and leaves "+ Add details" collapsed
  When the user clicks Save Watch
  Then POST /api/v1/library/watches is sent with watch_format: "home"
  And expanding "+ Add details" shows the Home format chip pre-selected (aria-pressed="true") so the user can switch to Theater or Airplane or toggle it off
```
