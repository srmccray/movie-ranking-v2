---
id: '0027'
title: "View genre spiderweb radar breakdown"
status: Accepted
created: 2026-12-21
persona: "Sam"
target_bc: "analytics"
feature: "FEAT-ANAL-27"
governing_prd: "PRD-0003"
scenarios:
  - "Analytics renders a 6-axis polar SVG spiderweb radar chart of top genres"
  - "Toggling between Watch Count and Average Rating updates radar vertices and accessible metrics"
---

# US-0027 — View genre spiderweb radar breakdown

## Governing PRD
- [`PRD-0003: Viewing Analytics`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Sam,
**I want** to see my genre breakdown rendered as a spiderweb radar chart with both watch count and average rating modes,
**So that** I can spot my genre balance and favorites at a glance just like in v1.

## Acceptance Criteria

```gherkin
Scenario: Analytics renders a 6-axis polar SVG spiderweb radar chart of top genres
  Given an authenticated user has logged watches across multiple TMDB genres
  When the user opens the Analytics view
  Then a polar SVG spiderweb radar chart with 6 labeled axes is rendered
  And fewer than 6 user genres are cleanly padded with default genre axes
```

```gherkin
Scenario: Toggling between Watch Count and Average Rating updates radar vertices and accessible metrics
  Given the genre spiderweb radar chart is displayed in Watch Count mode
  When the user switches the metric toggle to "Average Rating"
  Then the radar polygon and data points rescale to the 1 to 5 average rating per genre
  And screen-reader accessible labels and summary data reflect the active metric
```
