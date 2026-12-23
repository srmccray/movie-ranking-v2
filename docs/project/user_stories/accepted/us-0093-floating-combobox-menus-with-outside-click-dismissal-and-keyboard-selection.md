---
id: '0093'
title: "Float MovieAutocomplete and TokenPillInput dropdowns above layout flow with outside-click dismissal, keyboard selection, and non-destructive quick chips"
status: Accepted
created: 2026-12-23
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-93"
governing_prd: "PRD-0002"
scenarios:
  - "MovieAutocomplete and TokenPillInput suggestion lists float as absolute overlays without pushing page or modal content down"
  - "Clicking outside or tabbing away dismisses open autocomplete and token suggestion menus cleanly"
  - "Arrow keys and Enter select TokenPillInput suggestions and clicking quick-add chips preserves any un-committed typed text"
---

# US-0093 — Float MovieAutocomplete and TokenPillInput dropdowns above layout flow with outside-click dismissal, keyboard selection, and non-destructive quick chips

## Governing PRD
- [`PRD-0002: Watch Log, Ratings, and Rewatch History`](../../product/accepted/prd-0002-watch-log-and-ratings.md)

## User Story

**As a** Sam,
**I want** movie autocomplete and tag/companion suggestion dropdowns to float cleanly above the page, dismiss on outside click or blur, and support keyboard arrow selection without wiping typed text,
**So that** searching and tagging feel fast and never shove cards or modal buttons around.

## Acceptance Criteria

```gherkin
Scenario: MovieAutocomplete and TokenPillInput suggestion lists float as absolute overlays without pushing page or modal content down
  Given the user types in MovieAutocomplete or TokenPillInput
  When matching suggestions appear
  Then the listbox renders as a floating absolute overlay above surrounding cards and modal footers without shifting layout below

Scenario: Clicking outside or tabbing away dismisses open autocomplete and token suggestion menus cleanly
  Given MovieAutocomplete or TokenPillInput has an open suggestion dropdown
  When the user clicks outside the combobox or tabs focus away
  Then the suggestion dropdown closes cleanly

Scenario: Arrow keys and Enter select TokenPillInput suggestions and clicking quick-add chips preserves any un-committed typed text
  Given the user is typing in TokenPillInput
  When navigating suggestions with ArrowDown/ArrowUp and pressing Enter, or clicking a quick-add chip while draft text is in the input
  Then keyboard selection commits the highlighted suggestion and quick-add chips preserve un-committed draft input
```
