---
id: '0002'
title: "Account deletion purges my data"
status: Accepted
created: 2026-12-20
persona: "Sam"
target_bc: "core"
feature: "FEAT-CORE-02"
governing_prd: "PRD-0001"
scenarios:
  - "Signed user.deleted webhook removes all my rows"
  - "Invalid webhook signature is rejected"
---

# US-0002 — Account deletion purges my data

## Governing PRD
- [`PRD-0001: Identity-Service Sign-In`](../../product/accepted/prd-0001-identity-service-sign-in.md)

## User Story

**As a** Sam,
**I want** to "Account deletion purges my data",
**So that** the core context delivers the PRD outcome through its public frontdoor.

## Acceptance Criteria

```gherkin
Scenario: Signed user.deleted webhook removes all my rows
  Given my library contains ratings
  When identity-service delivers a validly signed user.deleted webhook for my sub
  Then the API returns an empty library for that sub
```

```gherkin
Scenario: Invalid webhook signature is rejected
  Given a webhook with a bad signature
  When it is posted to the webhook endpoint
  Then the response is 401 and no data changes
```
