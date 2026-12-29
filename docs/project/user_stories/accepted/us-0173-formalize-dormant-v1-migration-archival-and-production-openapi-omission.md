---
id: US-0173
title: "Formalize dormant v1-migration archival and production OpenAPI omission"
status: Accepted
created: 2026-12-28
persona: Robin
governing_prd: PRD-0018
feature_id: FEAT-IMPT-173
---

# US-0173: Formalize dormant v1-migration archival and production OpenAPI omission

**As** Robin,
**I want** the dormant status of `v1-migration` documented and its omission from production OpenAPI verified,
**So that** operators know the one-time cutover is archived and production exposes zero legacy import surface.

## Acceptance Criteria

```gherkin
Feature: Dormant v1-Migration Archival & Production OpenAPI Omission

  Scenario: Production OpenAPI omits /api/v1/imports/v1-migration by default
    Given Settings with app_env="production" and enable_v1_migration unset
    When app.openapi() is inspected
    Then /api/v1/imports/v1-migration is absent from paths
```
