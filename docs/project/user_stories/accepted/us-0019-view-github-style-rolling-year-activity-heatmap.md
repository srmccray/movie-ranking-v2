---
id: '0019'
title: "View GitHub-style rolling-year activity heatmap"
status: Accepted
created: 2026-12-20
persona: "Sam"
target_bc: "web"
feature: "FEAT-ANAL-19"
governing_prd: "PRD-0003"
scenarios:
  - "Analytics page renders a rolling-year contribution heatmap"
  - "Heatmap cells reflect daily watch counts across 4 intensity tiers"
---

# US-0019 — View GitHub-style rolling-year activity heatmap

## Governing PRD
- [`PRD-0003: Viewing Analytics`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Sam,
**I want** a GitHub-style rolling-year activity heatmap on the Analytics page,
**So that** I can visually spot my watching streaks and cadence at a glance.

## Acceptance Criteria

```gherkin
Scenario: Analytics page renders a rolling-year contribution heatmap
  Given I have logged watches in my library
  When I open the Analytics tab
  Then a Sunday-aligned rolling-year activity grid renders with month headers, Mon/Wed/Fri labels, and a Less-to-More legend
```

```gherkin
Scenario: Heatmap cells reflect daily watch counts across 4 intensity tiers
  Given GET /api/v1/analytics/activity returns daily watch counts
  When I inspect or focus a day cell in the heatmap
  Then its intensity level and accessible summary reflect the watch count for that date
```
