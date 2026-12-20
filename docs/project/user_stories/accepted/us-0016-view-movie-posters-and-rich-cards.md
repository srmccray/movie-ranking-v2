---
id: '0016'
title: "View movie posters and rich metadata cards"
status: Accepted
created: 2026-12-20
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-16"
governing_prd: "PRD-0009"
scenarios:
  - "Library cards display movie posters alongside stacked metadata"
  - "Missing or broken poster URLs render accessible fallback artwork"
---

# US-0016 — View movie posters and rich metadata cards

## Governing PRD
- [`PRD-0009: UX Foundations`](../../product/accepted/prd-0009-ux-foundations.md)

## User Story

**As a** Quinn,
**I want** each movie card to display a movie poster, gold star rating, genres, runtime, and director with clean fallback artwork,
**So that** the library is visually engaging and accessible on both desktop and mobile.

## Acceptance Criteria

```gherkin
Scenario: Library cards display movie posters alongside stacked metadata
  Given I have watched movies in my library
  When I view the home page
  Then each movie card displays its poster image, title, year, genres, runtime, director, gold star rating, and watch date
```

```gherkin
Scenario: Missing or broken poster URLs render accessible fallback artwork
  Given a movie has a null or failing poster URL
  When its card renders
  Then a styled cinema placeholder graphic is shown without broken-image icons or layout shift
```
