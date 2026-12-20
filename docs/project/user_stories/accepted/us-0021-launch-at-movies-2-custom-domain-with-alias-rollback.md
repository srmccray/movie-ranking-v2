---
id: '0021'
title: "Launch at movies-2 custom domain with alias rollback"
status: Accepted
created: 2026-12-20
persona: "Sam"
target_bc: "infra"
feature: "FEAT-INFR-21"
governing_prd: "PRD-0008"
scenarios:
  - "CDK stack provisions ECR DockerImageFunction, live alias, and movies-2 Route53 routing"
  - "Deploy pipeline runs unpooled migrations, updates live alias, and rolls back on smoke failure"
---

# US-0021 — Launch at movies-2 custom domain with alias rollback

## Governing PRD
- [`PRD-0008: Low-Cost Serverless Deployment`](../../product/accepted/prd-0008-low-cost-serverless-deployment.md)

## User Story

**As a** Sam,
**I want** Movie Ranking v2 deployed via ECR container Lambda and CloudFront at `https://movies-2.stephenmccray.com` with automated alias rollback,
**So that** I can run v2 in production alongside v1 and later swap `domainName` cleanly to `movies.stephenmccray.com`.

## Acceptance Criteria

```gherkin
Scenario: CDK stack provisions ECR DockerImageFunction, live alias, and movies-2 Route53 routing
  Given the CDK infra app synthesizes
  When MovieRankingV2Stack is inspected
  Then it defines an ARM64 DockerImageFunction, ECR repository, live alias, CloudFront SpaRewriteFunction, and configurable Route53 domain defaulting to movies-2.stephenmccray.com
```

```gherkin
Scenario: Deploy pipeline runs unpooled migrations, updates live alias, and rolls back on smoke failure
  Given deploy.yml rolls out main
  When post-deploy smoke checks run against /healthz?check_db=true and /
  Then passing checks keep the live alias on the new version while failures roll back to the previous version
```
