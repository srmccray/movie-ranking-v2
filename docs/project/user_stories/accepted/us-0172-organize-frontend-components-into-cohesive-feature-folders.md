---
id: US-0172
title: "Organize frontend components into cohesive feature folders"
status: Accepted
created: 2026-12-28
persona: Dev
governing_prd: PRD-0018
feature_id: FEAT-WEB-172
---

# US-0172: Organize frontend components into cohesive feature folders

**As** Dev,
**I want** `web/src/components/` organized into `common/`, `library/`, `watchlist/`, `analytics/`, `rankings/`, and `wrapped/`,
**So that** UI components mirror backend bounded contexts and remain easy to discover.

## Acceptance Criteria

```gherkin
Feature: Feature-Grouped Frontend Components

  Scenario: All 67 components reside in cohesive feature directories with clean imports
    Given web/src/components files are moved into common/, library/, watchlist/, analytics/, rankings/, and wrapped/
    When eslint, tsc --noEmit, vitest, and Playwright E2E run
    Then all type checks, unit tests, and E2E specs pass without behavioral changes
```
