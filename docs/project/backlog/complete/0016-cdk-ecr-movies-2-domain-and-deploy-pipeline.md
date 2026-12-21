---
id: '0016'
title: "CDK ECR stack, movies-2.stephenmccray.com domain & deploy pipeline"
status: Complete
prs:
  - "#19"
  - "#21"
  - "#22"
created: 2026-12-20
persona: Sam
target_bc: infra
dependencies:
  - TASK-0014
governing_adrs:
  - ADR-0018
  - ADR-0019
  - ADR-0024
governing_prds:
  - PRD-0008
governing_stories:
  - US-0021
---

# TASK-0016: CDK ECR stack, movies-2.stephenmccray.com domain & deploy pipeline

## Summary
Upgrade `infra/` to `MovieRankingOidcRoleStack` + `MovieRankingV2Stack` (`ecr.Repository`, `lambda.DockerImageFunction` ARM64, `live` alias, `SpaRewriteFunction`, Route53 `movies-2.stephenmccray.com` configurable for future cutover to `movies.stephenmccray.com`), add `scripts/bootstrap_ssm.py`, `scripts/register_oidc_client.py`, `scripts/simulate_deploy_iam.py`, `.github/workflows/deploy.yml`, and `.github/workflows/canary.yml`.

## Mutation & Property Scope
`infra/tests/stack.test.ts`, `npx --prefix infra cdk synth --all`, and `tests/test_guardrail_scripts.py`.

## Definition of Done
1. `cdk synth --all` produces `MovieRankingOidcRoleStack` and `MovieRankingV2Stack` with ECR `DockerImageFunction`, `live` alias, and `movies-2.stephenmccray.com` routing.
2. `deploy.yml` runs path-scoped CDK deploy, unpooled Alembic migration, S3 sync, ECR push, `live` alias promotion, and `/healthz?check_db=true` smoke check with automatic rollback.
