---
id: US-0161
title: "Keep desktop Movies and Watchlist toolbars on one row with concise view-mode chips and 1040px shell"
status: Accepted
created: 2026-12-28
persona: Quinn
governing_prd: PRD-0011
feature_id: FEAT-WEB-161
---

# US-0161: Keep desktop Movies and Watchlist toolbars on one row with concise view-mode chips and 1040px shell

**As** Quinn,
**I want** concise `Feed | List | Poster | Rank` view-mode chips and a `1040px` desktop `.app-shell` with proportionally scaled `ActivityHeatmap` cells,
**So that** the `Movies` and `Watchlist` toolbars stay on a single horizontal row on desktop without wrapping while preserving balanced layout proportions.

## Acceptance Criteria

```gherkin
Feature: Single-Row Desktop Library Toolbar and 1040px Cinema Shell

  Scenario: Movies toolbar stays on one horizontal row on desktop
    Given Quinn is signed in on the "Movies" tab at desktop width ">=1040px"
    When the library toolbar renders "Recently Watched (<count>)", "Pick a Rewatch", "Feed", "List", "Poster", "Rank", and "Sort by"
    Then the "Recently Watched" heading and "Sort by" control share a single horizontal row without wrapping

  Scenario: Watchlist toolbar uses matching concise view-mode chips on one row
    Given Quinn is signed in on the "Watchlist" tab at desktop width ">=1040px"
    When the watchlist toolbar renders "Pick a Watch", "Feed", "List", "Poster", and "Sort by"
    Then all view-mode chips match Movies concisely and the heading and "Sort by" share one horizontal row

  Scenario: ActivityHeatmap scales proportionally inside the 1040px desktop shell
    Given Quinn opens the "Analytics" tab
    When the "Activity" heatmap renders on desktop (">980px") and smaller viewports ("<=980px")
    Then desktop cells scale to 13px with 4px gaps while month header labels stay aligned via shared step sizing
```
