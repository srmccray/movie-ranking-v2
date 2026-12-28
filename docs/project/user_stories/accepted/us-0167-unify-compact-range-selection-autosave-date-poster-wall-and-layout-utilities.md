---
id: US-0167
title: "Unify compact range selection, auto-save date, poster wall, and layout utilities"
status: Accepted
created: 2026-12-28
persona: Quinn
governing_prd: PRD-0017
feature_id: FEAT-WEB-167
---

# US-0167: Unify compact range selection, auto-save date, poster wall, and layout utilities

**As** Quinn,
**I want** Shift-click range selection, debounced auto-save dates, poster-wall tiles, and flex layout classes unified across `Movies` and `Watchlist`,
**So that** compact bulk editing and poster browsing feel consistent while eliminating repeated inline styles.

## Acceptance Criteria

```gherkin
Feature: Shared Compact List, Poster Wall, and CSS Utilities

  Scenario: Movies and Watchlist compact lists share Shift-click range selection and auto-save dates
    Given Quinn switches to List view on Movies or Watchlist
    When Quinn Shift-clicks a range of checkboxes or updates a row date
    Then range selection toggles all rows inclusively and debounced date saves trigger on valid dates
    And PosterWallGrid and WatchlistPosterWallGrid render via the shared PosterWallTile primitive
```
