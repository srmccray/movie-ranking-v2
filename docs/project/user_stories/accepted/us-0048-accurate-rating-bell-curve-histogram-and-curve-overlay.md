---
id: '0048'
title: "Render an accurate 1-5 star rating bell curve with visible non-mode buckets, baseline histogram bars, and smooth curve silhouette"
status: Accepted
created: 2026-12-21
persona: "Quinn"
target_bc: "web"
feature: "FEAT-ANAL-48"
governing_prd: "PRD-0003"
scenarios:
  - "All non-zero 1-5 star buckets render visible baseline-anchored bars and a smooth bell-curve silhouette in Dark and Light themes"
  - "Static CSS invariant check rejects unresolved var(--...) custom properties across stylesheets"
---

# US-0048 — Render an accurate 1-5 star rating bell curve with visible non-mode buckets, baseline histogram bars, and smooth curve silhouette

## Governing PRD
- [`PRD-0003: Viewing Analytics`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Quinn,
**I want** the Rating Bell Curve card to render every `1★`–`5★` bucket cleanly from a shared baseline with a smooth bell-curve silhouette and zero broken CSS variable gradients,
**So that** users can immediately read the full shape of their rating distribution rather than seeing empty dark boxes around a single highlighted mode bar.

## Acceptance Criteria

```gherkin
Scenario: All non-zero 1-5 star buckets render visible baseline-anchored bars and a smooth bell-curve silhouette in Dark and Light themes
  Given an authenticated user with rated watches across 1 through 5 stars views the Analytics Bento dashboard
  When the Rating Bell Curve card renders in either Dark or Light theme
  Then every non-zero star bucket renders a visible non-transparent proportional bar anchored to a shared bottom baseline with its count positioned directly above the bar peak and a smooth SVG curve overlay connecting the bucket peaks
```

```gherkin
Scenario: Static CSS invariant check rejects unresolved var(--...) custom properties across stylesheets
  Given the project stylesheets under web/src/styles/*.css
  When scripts/ci_invariants.py runs
  Then every CSS var(--token) reference resolves to a defined custom property in web/src/styles/*.css
```
