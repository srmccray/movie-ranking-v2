---
id: '0118'
title: "Wire the API alarm email through the reusable deploy so alarms reach a subscriber"
status: Accepted
created: 2026-12-24
persona: "Sam"
target_bc: "infra"
feature: "FEAT-INFRA-118"
governing_prd: "PRD-0008"
scenarios:
  - "Alarm topic gets an email subscription only when ALERT_EMAIL is configured"
  - "Adding the subscription is purely additive in production"
---

# US-0118 — Wire the API alarm email through the reusable deploy so alarms reach a subscriber

## Governing PRD
- [`PRD-0008: Low-Cost Serverless Deployment`](../../product/accepted/prd-0008-low-cost-serverless-deployment.md)

## User Story

**As a** Sam,
**I want** the Lambda error, throttle, latency and 5XX alarms to email me,
**So that** I find out about production breakage from an alert rather than from a broken page.

## Acceptance Criteria

```gherkin
Scenario: Alarm topic gets an email subscription only when ALERT_EMAIL is configured
  Given MovieRankingV2Stack synthesized with ALERT_EMAIL set in the environment
  When inspecting the template
  Then the ApiMonitoring topic has one AWS::SNS::Subscription with Protocol email
  And synthesizing without ALERT_EMAIL produces no subscription

Scenario: Adding the subscription is purely additive in production
  Given the PR's cdk diff MovieRankingV2Stack
  When platform-ci aws-preflight --fail-on-replacement runs
  Then the diff adds one AWS::SNS::Subscription with 0 replacements and 0 deletions
```
