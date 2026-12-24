---
id: '0110'
title: "Migrate deploy, canary, pages, mutation, and dependency audit workflows to platform-ci"
status: Accepted
created: 2026-12-23
persona: "Sam"
target_bc: "infra"
feature: "FEAT-CICD-110"
governing_prd: "PRD-0008"
scenarios:
  - "Deploy, canary, pages, mutation, and dependency audit workflows delegate to SHA-pinned reusable workflows"
  - "Live production deployment and smoke checks verify /healthz?check_db=true after cutover"
---

# US-0110 — Migrate deploy, canary, pages, mutation, and dependency audit workflows to platform-ci

## Governing PRD
- [`PRD-0008: Low-Cost Serverless Deployment`](../../product/accepted/prd-0008-low-cost-serverless-deployment.md)

## User Story

**As a** Sam,
**I want** `deploy.yml`, `canary.yml`, `deploy-pages.yml`, `mutation.yml`, and `dependency-audit.yml` to delegate cleanly to SHA-pinned reusable workflows in `srmccray/platform-ci`,
**So that** production deploys remain safe, cheap, and verifiable with minimal repo-local workflow boilerplate.

## Acceptance Criteria

```gherkin
Scenario: Deploy, canary, pages, mutation, and dependency audit workflows delegate to SHA-pinned reusable workflows
  Given all repository workflows call srmccray/platform-ci/.github/workflows/reusable-*.yml by 40-char commit SHA
  When validating workflow triggers, inputs, secrets, and supply-chain invariants
  Then AWS preflight, ARM64 Lambda deploy with rollback, daily-hour canary DB probing, Diataxis Pages, mutation gate, and cooldown audit are preserved

Scenario: Live production deployment and smoke checks verify /healthz?check_db=true after cutover
  Given the migrated deploy and canary workflows run against main
  When invoking platform-ci smoke-check against https://movies.stephenmccray.com with DB checks
  Then the root SPA and health endpoint return HTTP 200 without alias rollback
```
