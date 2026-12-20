---
id: '0011'
title: "Use the app accessibly on mobile"
status: Accepted
created: 2026-12-20
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-11"
governing_prd: "PRD-0009"
scenarios:
  - "Primary screens pass automated a11y checks"
  - "Quick-add reachable within two taps"
---

# US-0011 — Use the app accessibly on mobile

## Governing PRD
- [`PRD-0009: UX Foundations`](../../product/accepted/prd-0009-ux-foundations.md)

## User Story

**As a** Quinn,
**I want** to "Use the app accessibly on mobile",
**So that** the web context delivers the PRD outcome through its public frontdoor.

## Acceptance Criteria

```gherkin
Scenario: Primary screens pass automated a11y checks
  Given the primary screens
  When an automated axe scan runs in Playwright
  Then there are no serious or critical violations
```

```gherkin
Scenario: Quick-add reachable within two taps
  Given a mobile viewport on the home screen
  When I count taps to start adding a movie
  Then it takes at most two taps
```
