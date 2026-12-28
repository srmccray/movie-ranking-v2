---
id: '0144'
title: "Rebuild Watchlist Compact Quick-Edit List and clean Poster Wall to match Movies"
status: Accepted
created: 2026-12-27
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-144"
governing_prd: "PRD-0013"
scenarios:
  - "Watchlist Compact List renders horizontal card rows with inline date commit, details accordion, and two-step delete"
  - "Watchlist Poster Wall renders clean borderless poster cards with zero unwatched overlay clutter and gold hover lift"
---

# US-0144 — Rebuild Watchlist Compact Quick-Edit List and clean Poster Wall to match Movies

## Governing PRD
- [`PRD-0013: Watchlist and Recommendations`](../../product/accepted/prd-0013-watchlist-and-recommendations.md)

## User Story

**As a** Sam,
**I want** Watchlist Compact List and Poster Wall to use the exact same visual layout, compact row ergonomics, and clean borderless poster cards as Movies,
**So that** I can scan posters cleanly and bulk-curate recommendations quickly.

## Acceptance Criteria

```gherkin
Scenario: Watchlist Compact List renders horizontal card rows with inline date commit, details accordion, and two-step delete
  Given Watchlist items in Compact List mode
  When inspecting each row, editing the date inline, opening + Details, or deleting a row
  Then each row renders a horizontal card with 28x42 thumbnail, auto-saving date input, + Log Watch, accordion editor, and two-step Confirm Delete

Scenario: Watchlist Poster Wall renders clean borderless poster cards with zero unwatched overlay clutter and gold hover lift
  Given Watchlist items in Poster Wall mode
  When inspecting unwatched vs watched items
  Then unwatched posters display clean artwork and title with zero overlaid badge text
  And watched posters display rating and favorite overlay pills matching Movies
```
