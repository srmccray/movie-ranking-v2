---
id: '0026'
title: "Infinite scroll past movies feed"
status: Accepted
created: 2026-12-21
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-26"
governing_prd: "PRD-0002"
scenarios:
  - "Scrolling to the bottom of the watched feed appends the next page while preserving sort"
  - "Changing sort resets to page 1 and accessible Load more and Back to top controls work"
---

# US-0026 — Infinite scroll past movies feed

## Governing PRD
- [`PRD-0002: Watch Log, Ratings, and Rewatch History`](../../product/accepted/prd-0002-watch-log-and-ratings.md)

## User Story

**As a** Sam,
**I want** my past watched movies feed to load additional pages automatically as I scroll down,
**So that** I can browse my entire library smoothly without clicking Previous or Next page buttons.

## Acceptance Criteria

```gherkin
Scenario: Scrolling to the bottom of the watched feed appends the next page while preserving sort
  Given an authenticated user has more than one page of watches in their library
  When the user scrolls near the bottom sentinel of the watched feed
  Then page 2 is fetched with the active sort order and appended below page 1
  And the UI displays "Showing X of Y" without manual Previous or Next pagination buttons
```

```gherkin
Scenario: Changing sort resets to page 1 and accessible Load more and Back to top controls work
  Given the user has loaded multiple pages via infinite scroll
  When the user changes the sort order or activates the keyboard "Load more" or "Back to top" controls
  Then sort changes reset to page 1 cleanly and keyboard users can trigger pagination and return to top
```
