---
id: '0014'
title: "Add movies inline on the home page"
status: Accepted
created: 2026-12-20
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-14"
governing_prd: "PRD-0002"
scenarios:
  - "Home page presents inline add-movie composer above recent watches"
  - "Selecting a movie and saving inline refreshes recent watches"
  - "Clicking Log Rewatch pre-fills the inline composer"
---

# US-0014 — Add movies inline on the home page

## Governing PRD
- [`PRD-0002: Watch Log, Ratings, and Rewatch History`](../../product/accepted/prd-0002-watch-log-and-ratings.md)

## User Story

**As a** Sam,
**I want** the first page after login to show an inline add-movie panel above my recently watched movies,
**So that** logging a movie I just watched takes zero modal clicks.

## Acceptance Criteria

```gherkin
Scenario: Home page presents inline add-movie composer above recent watches
  Given I am signed in and open the home page
  Then the inline add-movie search composer is immediately visible above my recently watched movie cards
```

```gherkin
Scenario: Selecting a movie and saving inline refreshes recent watches
  Given I select a movie from the inline autocomplete dropdown
  When I choose a 1-to-5 star rating and watch date and click Save Watch
  Then the movie appears in my recently watched cards and the inline composer resets for the next entry
```

```gherkin
Scenario: Clicking Log Rewatch pre-fills the inline composer
  Given a movie card is displayed in my library
  When I click Log Rewatch on that card
  Then the inline composer pre-selects that movie so I can record a rewatch with a new date and rating
```
