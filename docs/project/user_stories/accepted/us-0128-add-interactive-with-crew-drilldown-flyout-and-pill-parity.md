---
id: '0128'
title: "Add interactive With Crew drilldown flyout and Viewing Companions split-pill visual parity"
status: Accepted
created: 2026-12-24
persona: "Sam"
target_bc: "analytics"
feature: "FEAT-ANAL-128"
governing_prd: "PRD-0003"
scenarios:
  - "With Crew drilldown returns all watches logged with at least one companion"
  - "Viewing Companions renders Solo and With Crew with matching split-pill styling and interactive flyouts"
---

# US-0128 — Add interactive With Crew drilldown flyout and Viewing Companions split-pill visual parity

## Governing PRD
- [`PRD-0003: Viewing Analytics`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Sam,
**I want** the "With Crew" summary pill in Viewing Companions to match the "Solo" pill visually and open a slide-over drilldown flyout of all crew-watched films,
**So that** I can explore every movie I watched with company just as easily as solo watches.

## Acceptance Criteria

```gherkin
Scenario: With Crew drilldown returns all watches logged with at least one companion
  Given an authenticated owner with solo watches and crew watches
  When requesting GET /api/v1/analytics/drilldown?kind=companion&value=__crew__
  Then the response returns 200 with label With Crew and strictly the watches with non-empty watched_with
  And Solo (__solo__) and With Crew (__crew__) form a disjoint partition of scoped watches

Scenario: Viewing Companions renders Solo and With Crew with matching split-pill styling and interactive flyouts
  Given Viewing Companions has crew_watches greater than zero
  When the user clicks the With Crew button
  Then AnalyticsDrilldownDrawer opens with kind=companion and value=__crew__
  And Solo and With Crew pills share uniform typography and height
```
