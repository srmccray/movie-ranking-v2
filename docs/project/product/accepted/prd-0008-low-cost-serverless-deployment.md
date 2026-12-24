---
id: '0008'
title: Low-Cost Serverless Deployment
status: Accepted
created: 2026-12-20
target_persona: Sam
component: infra
---

# PRD-0008 — Low-Cost Serverless Deployment

## Who this is for

- **Sam**: Lambda, CloudFront/S3 and Neon with near-zero idle cost.

## What the person cannot do today

- No v2 hosting; v1 hosting choices are not binding.

## What good looks like

1. Serverless (ARM64 Lambda, HTTP API, CloudFront/S3 OAC, Neon scale-to-zero) tuned for sporadic ~1x/week average (~1x/day max) usage.
2. CDK-defined infra; CI-gated deploys; SSM secrets; no VPC/NAT Gateway; 14-day CloudWatch log retention.
3. Target **~$0–$1/month expected spend (<$2/month ceiling)**.

## What this does not do

- High-availability, multi-region, or NAT Gateway VPCs.

## Checkable Outcomes

1. Monthly idle/light-usage AWS + Neon spend stays under the `$2/month` ceiling (`~$0–$1/month` target).
2. Deploy is reproducible from CI with automated Alembic migrations.
3. Cold start + Neon wake remains acceptable for the quick-add flow.

## Linked User Stories

- [`US-0010`: Deploy cheaply and reproducibly](../../user_stories/accepted/us-0010-deploy-cheaply-and-reproducibly.md)
- [`US-0021`: Launch at movies-2 custom domain with alias rollback](../../user_stories/accepted/us-0021-launch-at-movies-2-custom-domain-with-alias-rollback.md)
- [`US-0023`: Cut over to movies.stephenmccray.com and retire v1](../../user_stories/accepted/us-0023-cut-over-to-movies-domain-and-retire-v1.md)
- [`US-0088`: Align CDK Lambda ECR image reference and scope deploy-role IAM resource ARNs](../../user_stories/accepted/us-0088-align-cdk-lambda-ecr-image-reference-and-scope-deploy-role-iam-resource-arns.md)
- [`US-0110`: Migrate deploy, canary, pages, mutation, and dependency audit workflows to platform-ci](../../user_stories/accepted/us-0110-migrate-deploy-canary-pages-and-audit-workflows-to-platform-ci.md)
- [`US-0111`: Cut infra over to SHA-pinned platform-cdk with zero replacements](../../user_stories/accepted/us-0111-cut-infra-over-to-sha-pinned-platform-cdk-with-zero-replacements.md)
- [`US-0112`: Add uniform API monitoring alarms from platform-cdk](../../user_stories/accepted/us-0112-add-uniform-api-monitoring-alarms-from-platform-cdk.md)
- [`US-0118`: Wire the API alarm email through the reusable deploy so alarms reach a subscriber](../../user_stories/accepted/us-0118-wire-api-alarm-email-through-reusable-deploy.md)

## Implementing Backlog Tasks

- [`TASK-0009`: Low-cost AWS CDK, Lambda, CloudFront & Neon deploy, Mutmut & Docs](../../backlog/complete/0009-low-cost-cdk-lambda-cloudfront-neon-deploy.md)
- [`TASK-0016`: CDK ECR stack, movies-2.stephenmccray.com domain & deploy pipeline](../../backlog/complete/0016-cdk-ecr-movies-2-domain-and-deploy-pipeline.md)
- [`TASK-0018`: Production cutover to movies.stephenmccray.com & v1 retirement](../../backlog/complete/0018-production-movies-domain-cutover-and-v1-retirement.md)
- [`TASK-0088`: Standalone Infra: Align CDK ApiFunction ECR image wiring and tighten deploy-role.ts resource ARNs](../../backlog/complete/0088-standalone-infra-align-cdk-lambda-ecr-wiring-and-scope-deploy-role-resource-arns.md)
- [`TASK-0110`: Migrate deploy, canary, pages, mutation, and dependency-audit workflows to platform-ci](../../backlog/complete/0110-migrate-deploy-canary-pages-mutation-and-audit-workflo.md)
- [`TASK-0111`: Cut infra over to SHA-pinned platform-cdk with zero replacements](../../backlog/complete/0111-cut-infra-over-to-sha-pinned-platform-cdk-zero-replac.md)
- [`TASK-0112`: Add uniform API monitoring alarms from platform-cdk](../../backlog/complete/0112-add-uniform-api-monitoring-alarms-from-platform-cdk.md)
- [`TASK-0118`: Wire the API alarm email through the reusable deploy so alarms reach a subscriber](../../backlog/complete/0118-wire-api-alarm-email-through-reusable-deploy.md)
