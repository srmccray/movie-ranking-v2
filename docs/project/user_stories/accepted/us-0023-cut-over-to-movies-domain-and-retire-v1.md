---
id: '0023'
title: "Cut over to movies.stephenmccray.com and retire v1"
status: Accepted
created: 2026-12-21
persona: "Sam"
target_bc: "infra"
feature: "FEAT-INFR-23"
governing_prd: "PRD-0008"
scenarios:
  - "Route53, CloudFront, ACM, SSM, and OIDC callbacks serve v2 at movies.stephenmccray.com"
  - "v1 CloudFormation stack, SSM parameters, Neon database, and GitHub repo are retired"
---

# US-0023 — Cut over to movies.stephenmccray.com and retire v1

## Governing PRD
- [`PRD-0008: Low-Cost Serverless Deployment`](../../product/accepted/prd-0008-low-cost-serverless-deployment.md)

## User Story

**As a** Sam,
**I want** Movie Ranking v2 promoted to `https://movies.stephenmccray.com` and all v1 cloud and database resources retired after data migration parity is verified,
**So that** I have a single production URL with zero duplicate hosting costs or stale credentials.

## Acceptance Criteria

```gherkin
Scenario: Route53, CloudFront, ACM, SSM, and OIDC callbacks serve v2 at movies.stephenmccray.com
  Given the v1 MovieRankingStack CNAME is released and v1 data is migrated with SHA-256 parity
  When MovieRankingV2Stack deploys with domainName movies.stephenmccray.com
  Then https://movies.stephenmccray.com serves / and /healthz?check_db=true with HTTP 200 and redirects /api/v1/auth/login to auth.stephenmccray.com
```

```gherkin
Scenario: v1 CloudFormation stack, SSM parameters, Neon database, and GitHub repo are retired
  Given https://movies.stephenmccray.com passes live smoke and canary checks on v2
  When v1 decommission completes
  Then MovieRankingStack, /movie-ranking/prod/* SSM parameters, Neon hidden-leaf-23380090, and srmccray/movie-ranking are retired cleanly
```
