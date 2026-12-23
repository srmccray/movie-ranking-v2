---
id: '0088'
title: "Align CDK Lambda ECR image reference and scope deploy-role IAM resource ARNs"
status: Accepted
created: 2026-12-22
persona: "Robin"
target_bc: "infra"
feature: "FEAT-INFRA-88"
governing_prd: "PRD-0008"
scenarios:
  - "ApiFunction in MovieRankingStack aligns with the movie-ranking-v2-api ECR repository without duplicate bootstrap asset builds"
  - "deploy-role.ts scopes CloudFront, S3, and IAM policy ARNs cleanly without breaking deploy or preflight"
  - "Standalone infra PR passes CDK synth, stack.test.ts, and simulate_deploy_iam.py --fail-on-replacement"
---

# US-0088 — Align CDK Lambda ECR image reference and scope deploy-role IAM resource ARNs

## Governing PRD
- [`PRD-0008: Low-Cost Serverless Deployment`](../../product/accepted/prd-0008-low-cost-serverless-deployment.md)

## User Story

**As a** Robin,
**I want** `MovieRankingStack` Lambda image wiring aligned with the dedicated `movie-ranking-v2-api` ECR repository in an isolated infra PR, and wildcard CloudFront/IAM policy ARNs tightened in `deploy-role.ts`,
**So that** `cdk synth`/`deploy` stops building a duplicate unused bootstrap container asset or risking tag overwrites, while IAM permissions stay least-privilege.

## Acceptance Criteria

```gherkin
Scenario: ApiFunction in MovieRankingStack aligns with the movie-ranking-v2-api ECR repository without duplicate bootstrap asset builds
  Given infra/lib/movie-ranking-stack.ts and .github/workflows/deploy.yml
  When synthesizing MovieRankingV2Stack
  Then ApiFunction references the dedicated ECR repository cleanly without creating redundant CDK bootstrap container assets

Scenario: deploy-role.ts scopes CloudFront, S3, and IAM policy ARNs cleanly without breaking deploy or preflight
  Given infra/lib/deploy-role.ts
  When inspecting CloudFront, S3, and IAM policy ARNs for deployRole and preflightRole
  Then permissions are scoped as tightly as CloudFormation allows while keeping deploy and preflight green

Scenario: Standalone infra PR passes CDK synth, stack.test.ts, and simulate_deploy_iam.py --fail-on-replacement
  Given an isolated infra PR per Custom Invariant #4
  When running CDK tests, cdk synth, and simulate_deploy_iam.py --fail-on-replacement
  Then all assertions pass with zero unintended resource replacements
```
