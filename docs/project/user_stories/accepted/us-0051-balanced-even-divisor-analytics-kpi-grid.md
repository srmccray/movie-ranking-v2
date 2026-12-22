---
id: '0051'
title: "Render the 6-tile Analytics Hero KPI strip in balanced 6x1, 3x2, and 2x3 divisor rows without orphan card wrapping"
status: Accepted
created: 2026-12-21
persona: "Quinn"
target_bc: "web"
feature: "FEAT-ANAL-51"
governing_prd: "PRD-0003"
scenarios:
  - "Analytics 6-KPI strip adapts across desktop, tablet, and mobile using 6, 3, and 2 column divisor grids with zero orphan rows"
---

# US-0051 — Render the 6-tile Analytics Hero KPI strip in balanced 6x1, 3x2, and 2x3 divisor rows without orphan card wrapping

## Governing PRD
- [`PRD-0003: Viewing Analytics`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Quinn,
**I want** the 6-tile Analytics Hero KPI strip to step cleanly between 6 columns (`6×1`), 3 columns (`3×2`), and 2 columns (`2×3`) across desktop, tablet, and mobile viewports,
**So that** the 6th tile (`Favorites`) never wraps onto an awkward orphan row by itself.

## Acceptance Criteria

```gherkin
Scenario: Analytics 6-KPI strip adapts across desktop, tablet, and mobile using 6, 3, and 2 column divisor grids with zero orphan rows
  Given an authenticated user opens the Viewing Analytics dashboard
  When the viewport width is desktop (>= 860px), tablet (520px-859px), or mobile (< 520px) inside the 960px app-shell
  Then .analytics-kpi-grid renders 6 columns (1 row) on desktop, 3 columns (2 rows) on tablet, and 2 columns (3 rows) on mobile with zero 5+1 or 4+2 orphan rows and zero horizontal overflow
```
