---
id: '0131'
title: "Enforce exact 100% Largest-Remainder percentage apportionment across Analytics and Wrapped breakdowns"
status: Accepted
created: 2026-12-24
persona: "Sam"
target_bc: "analytics"
feature: "FEAT-ANAL-131"
governing_prd: "PRD-0003"
scenarios:
  - "Complete percentage partitions sum strictly to 100.0 at 1 decimal place in backend analytics"
  - "Whole-integer percentage displays sum strictly to 100% without 99% or 101% rounding drift"
---

# US-0131 — Enforce exact 100% Largest-Remainder percentage apportionment across Analytics and Wrapped breakdowns

## Governing PRD
- [`PRD-0003: Viewing Analytics`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Sam,
**I want** complete percentage breakdowns across Analytics and Wrapped (such as Venue Formats 98% + 2% instead of 99% + 2%) to sum strictly to 100%,
**So that** charts and summary badges never show confusing 99% or 101% totals.

## Acceptance Criteria

```gherkin
Scenario: Complete percentage partitions sum strictly to 100.0 at 1 decimal place in backend analytics
  Given any non-empty sequence of category counts in backend analytics
  When share_pct values are apportioned using Largest Remainder (Hamilton)
  Then the sum of share_pct equals 100.0 within floating-point precision and non-zero counts remain positive

Scenario: Whole-integer percentage displays sum strictly to 100% without 99% or 101% rounding drift
  Given a complete breakdown such as 65 Home watches and 1 Theater watch
  When rendered in Venue Formats, Critic Calibration, Viewing Companions, or Wrapped Venues
  Then displayed whole percentages sum to 100% (98% and 2%)
```
