---
id: '0112'
title: "Add uniform API monitoring alarms from platform-cdk"
status: Accepted
created: 2026-12-24
persona: "Sam"
target_bc: "infra"
feature: "FEAT-INFRA-112"
governing_prd: "PRD-0008"
scenarios:
  - "ApiMonitoring adds one alarm topic and four alarms and changes nothing else"
---

# US-0112 — Add uniform API monitoring alarms from platform-cdk

## Governing PRD
- [`PRD-0008: Low-Cost Serverless Deployment`](../../product/accepted/prd-0008-low-cost-serverless-deployment.md)

## User Story

**As** Sam,
**I want** the same Lambda and HTTP API alarms identity-service runs, delivered by `ApiMonitoring` from platform-cdk,
**So that** errors, throttles, slow requests, and API 5XX spikes reach an SNS topic instead of going unnoticed.

## Acceptance Criteria

```gherkin
Scenario: ApiMonitoring adds one alarm topic and four alarms and changes nothing else
  Given MovieRankingV2Stack composed from platform-cdk factories
  When Sam adds ApiMonitoring and runs cdk diff against the live stack
  Then the diff adds exactly one SNS topic, its TLS-only topic policy, four CloudWatch alarms, and an email subscription only when alertEmail is set
  And no existing resource is modified, replaced, or deleted
```
