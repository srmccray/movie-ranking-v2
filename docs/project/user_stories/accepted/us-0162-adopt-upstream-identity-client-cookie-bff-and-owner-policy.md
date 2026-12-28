---
id: US-0162
title: "Adopt upstream identity-client Cookie BFF and owner policy"
status: Accepted
created: 2026-12-28
persona: Robin
governing_prd: PRD-0017
feature_id: FEAT-COMP-162
---

# US-0162: Adopt upstream identity-client Cookie BFF and owner policy

**As** Robin,
**I want** Movie Ranking v2 to mount `identity_client.build_bff_router` (`0.4.0`) instead of maintaining local BFF/PKCE copies,
**So that** auth security fixes, `/resume`, legacy cookie cleanup, and optional `owner_emails` restrictions come from the audited upstream SDK.

## Acceptance Criteria

```gherkin
Feature: Upstream Cookie BFF Integration

  Scenario: OIDC login, callback, refresh, resume, and me use identity_client.build_bff_router
    Given an unauthenticated browser session configured with BFFConfig
    When the user completes /api/v1/auth/login, /callback, /resume, and /refresh
    Then HttpOnly access, refresh, and csrf_token cookies rotate cleanly
    And GET /api/v1/auth/me returns BFFUserResponse with sub matching the principal

  Scenario: Non-allowlisted email is rejected when identity_owner_emails is configured
    Given identity_owner_emails restricts access to "sam@example.com"
    When a principal with email "stranger@example.com" calls /api/v1/auth/me
    Then the API responds with HTTP 403 Forbidden
```
