---
id: '0111'
title: "Cut infra over to SHA-pinned platform-cdk with zero replacements"
status: Accepted
created: 2026-12-24
persona: "Sam"
target_bc: "infra"
feature: "FEAT-INFRA-111"
governing_prd: "PRD-0008"
scenarios:
  - "The platform-cdk swap synthesizes identical templates and a zero-replacement live diff"
---

# US-0111 — Cut infra over to SHA-pinned platform-cdk with zero replacements

## Governing PRD
- [`PRD-0008: Low-Cost Serverless Deployment`](../../product/accepted/prd-0008-low-cost-serverless-deployment.md)

## User Story

**As** Sam,
**I want** `MovieRankingV2Stack` and `MovieRankingOidcRoleStack` composed from SHA-pinned `@srmccray/platform-cdk` factories instead of hand-written copies,
**So that** infrastructure fixes are shared with identity-service, and the cutover itself changes nothing in production.

## Acceptance Criteria

```gherkin
Scenario: The platform-cdk swap synthesizes identical templates and a zero-replacement live diff
  Given infra/package.json pins @srmccray/platform-cdk by git+https 40-char SHA under ignore-scripts=true
  When Sam synthesizes both stacks before and after the swap with the same context and runs cdk diff against the live stacks
  Then every resource, property, and output is unchanged apart from CDK Metadata
  And platform-ci aws-preflight --fail-on-replacement reports zero replacements and zero deletions
```
