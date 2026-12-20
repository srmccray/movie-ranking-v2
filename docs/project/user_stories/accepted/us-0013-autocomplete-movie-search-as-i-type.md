---
id: '0013'
title: "Autocomplete movie search as I type"
status: Accepted
created: 2026-12-20
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-13"
governing_prd: "PRD-0002"
scenarios:
  - "Typing triggers debounced autocomplete without a search button"
  - "Keyboard navigation selects a movie from the dropdown"
  - "Watch count badge appears for movies already in my library"
---

# US-0013 — Autocomplete movie search as I type

## Governing PRD
- [`PRD-0002: Watch Log, Ratings, and Rewatch History`](../../product/accepted/prd-0002-watch-log-and-ratings.md)

## User Story

**As a** Sam,
**I want** movie search to autocomplete matching titles with posters as I type,
**So that** I can select a movie immediately without clicking a Search button.

## Acceptance Criteria

```gherkin
Scenario: Typing triggers debounced autocomplete without a search button
  Given I am signed in on the home page
  When I type at least 2 characters into the movie search input
  Then matching movies appear in an autocomplete dropdown with poster thumbnails and release years without pressing a Search button
```

```gherkin
Scenario: Keyboard navigation selects a movie from the dropdown
  Given autocomplete search results are displayed
  When I press ArrowDown and Enter
  Then the highlighted movie is selected for rating and watch-date entry
```

```gherkin
Scenario: Watch count badge appears for movies already in my library
  Given I have watched a movie at least once
  When I search for that movie in the autocomplete input
  Then the dropdown option displays its existing watch count
```
