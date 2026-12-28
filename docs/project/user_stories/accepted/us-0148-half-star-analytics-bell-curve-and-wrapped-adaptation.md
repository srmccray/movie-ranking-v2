---
id: '0148'
title: "Render 10-bucket half-star Rating Bell Curve, drilldowns, and Wrapped dud/hot-take metrics"
status: Accepted
created: 2026-12-27
persona: "Sam"
target_bc: "analytics"
feature: "FEAT-ANLY-148"
governing_prd: "PRD-0003"
scenarios:
  - "Rating Bell Curve renders all 10 half-star buckets from 0.5 to 5.0 with interactive drilldown"
  - "Wrapped Duds and Hot Takes handle half-star thresholds and formatting cleanly"
---

# US-0148 — Render 10-bucket half-star Rating Bell Curve, drilldowns, and Wrapped dud/hot-take metrics

## Governing PRD
- [`PRD-0003: Viewing Analytics`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Sam,
**I want** my Rating Bell Curve, Calibration, drilldowns, and Wrapped summaries to reflect all 10 half-star buckets from 0.5 to 5.0,
**So that** half-star ratings appear accurately in my analytics and year-in-review story.

## Acceptance Criteria

```gherkin
Scenario: Rating Bell Curve renders all 10 half-star buckets from 0.5 to 5.0 with interactive drilldown
  Given watches across half-star and whole-star ratings
  When viewing Analytics and clicking the 4.5 ★ Bell Curve bar
  Then the Bell Curve renders 10 buckets (0.5 to 5) and opens the 4.5 ★ drilldown flyout

Scenario: Wrapped Duds and Hot Takes handle half-star thresholds and formatting cleanly
  Given a Wrapped report with half-star ratings including 0.5 and 4.5
  When generating the Wrapped payload
  Then Duds includes <=1.0 (or <=2.0 fallback) and Hot Takes formats half-star deltas cleanly
```
