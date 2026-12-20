---
id: '0010'
title: "Deploy cheaply and reproducibly"
status: Accepted
created: 2026-12-20
persona: "Sam"
target_bc: "infra"
feature: "FEAT-INFR-10"
governing_prd: "PRD-0008"
scenarios:
  - "CI deploys from main"
  - "Idle cost stays under ceiling"
---

# US-0010 — Deploy cheaply and reproducibly

## Governing PRD
- [`PRD-0008: Low-Cost Serverless Deployment`](../../product/accepted/prd-0008-low-cost-serverless-deployment.md)

## User Story

**As a** Sam,
**I want** to "Deploy cheaply and reproducibly",
**So that** the infra context delivers the PRD outcome through its public frontdoor.

## Acceptance Criteria

```gherkin
Scenario: CI deploys from main
  Given a green main branch
  When the deploy workflow runs
  Then migrations apply and the health endpoint returns 200
```

```gherkin
Scenario: Idle cost stays under ceiling
  Given one month of ~1x/week personal operation
  When I review the AWS + Neon cost report
  Then total spend is under the `$2/month` ceiling (`~$0–$1/month` target)
```
