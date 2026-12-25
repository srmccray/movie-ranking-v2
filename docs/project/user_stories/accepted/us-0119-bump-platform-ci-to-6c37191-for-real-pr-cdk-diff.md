---
id: '0119'
title: "Bump platform-ci to 6c37191 so the PR cdk diff gate checks a real diff"
status: Accepted
created: 2026-12-24
persona: "Robin"
target_bc: "core"
feature: "FEAT-CI-119"
governing_prd: "PRD-0007"
scenarios:
  - "All platform-ci references share the 6c37191 SHA"
  - "The PR replacement gate checks a real cdk diff"
---

# US-0119 — Bump platform-ci to 6c37191 so the PR cdk diff gate checks a real diff

## Governing PRD
- [`PRD-0007: Guardrails, Preflight and AI Evaluation`](../../product/accepted/prd-0007-guardrails--preflight-and-ai-evaluation.md)

## User Story

**As a** Robin,
**I want** movie-ranking-v2 on the platform-ci SHA that diffs the CDK stack from the infra directory,
**So that** the PR replacement gate actually blocks destructive infra changes, rather than passing an empty diff.

## Acceptance Criteria

```gherkin
Scenario: All platform-ci references share the 6c37191 SHA
  Given pyproject.toml, uv.lock and every workflow under .github/workflows
  When running uv run platform-ci supply-chain and grepping for srmccray/platform-ci references
  Then exactly one 40-char platform-ci SHA appears and it is 6c37191d2ca2713d7c76039082b2ca6077a15c7a

Scenario: The PR replacement gate checks a real cdk diff
  Given a pull request that changes .github/workflows
  When deploy / pr-aws-preflight runs
  Then its log contains a "Stack MovieRankingV2Stack" section and aws-preflight reports no cdk-diff-missing or replacement findings
```
