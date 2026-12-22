---
id: '0037'
title: "Render a cohesive analytics loading state without empty skeleton boxes underneath"
status: Accepted
created: 2026-12-21
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-37"
governing_prd: "PRD-0009"
scenarios:
  - "Loading the Analytics view displays a single clean loading state without orphan empty containers underneath"
  - "Primary views avoid stacking both a full-width spinner bar and blank skeleton boxes simultaneously"
---

# US-0037 — Render a cohesive analytics loading state without empty skeleton boxes underneath

## Governing PRD
- [`PRD-0009: UX Foundations`](../../product/accepted/prd-0009-ux-foundations.md)

## User Story

**As a** Quinn,
**I want** the Analytics loading state (and peer initial view loaders) to render a single cohesive loading indicator without two empty skeleton containers dangling beneath it,
**So that** switching to Analytics looks intentional and polished instead of broken while data is fetching.

## Acceptance Criteria

```gherkin
Scenario: Loading the Analytics view displays a single clean loading state without orphan empty containers underneath
  Given an authenticated user navigates to the Analytics tab while analytics API requests are pending
  When the loading UI renders
  Then AnalyticsView displays a single centered loading state (.loading-state-card) and zero orphan empty .skeleton containers underneath
```

```gherkin
Scenario: Primary views avoid stacking both a full-width spinner bar and blank skeleton boxes simultaneously
  Given initial data is loading in AnalyticsView or LibraryView
  When inspecting the busy loading container
  Then no blank 96px placeholder boxes are stacked below a full-width spinner card
```
