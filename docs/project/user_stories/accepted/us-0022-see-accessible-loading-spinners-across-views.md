---
id: '0022'
title: "See accessible loading spinners across views and actions"
status: Accepted
created: 2026-12-21
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-22"
governing_prd: "PRD-0009"
scenarios:
  - "Session check and initial view loads display an accessible loading spinner"
  - "Watch actions and sort refreshes display inline spinners without empty-library flash"
---

# US-0022 — See accessible loading spinners across views and actions

## Governing PRD
- [`PRD-0009: UX Foundations`](../../product/accepted/prd-0009-ux-foundations.md)

## User Story

**As a** Quinn,
**I want** accessible loading spinners (`role="status"`) on cold-start session checks, page loads, and watch mutations,
**So that** users always see immediate feedback during Lambda/Neon cold wakes without jarring empty-state flashes.

## Acceptance Criteria

```gherkin
Scenario: Session check and initial view loads display an accessible loading spinner
  Given the app is checking /api/v1/auth/me or fetching library watches or analytics
  When the network request is still in flight
  Then an accessible loading spinner with role="status" and descriptive label is rendered
```

```gherkin
Scenario: Watch actions and sort refreshes display inline spinners without empty-library flash
  Given an authenticated user is changing sort order, searching, saving, or deleting a watch
  When the mutation or refresh is in progress
  Then an inline spinner indicates progress while preserving existing feed tiles
```
