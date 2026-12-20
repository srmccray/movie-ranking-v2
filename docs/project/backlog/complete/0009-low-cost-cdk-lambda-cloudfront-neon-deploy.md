---
id: '0009'
title: "Low-cost AWS CDK, Lambda, CloudFront & Neon deploy, Mutmut & Docs"
status: Complete
prs:
  - "#10"
created: 2026-12-20
persona: Sam
target_bc: infra
dependencies:
  - TASK-0010
  - TASK-0011
governing_adrs:
  - ADR-0018
  - ADR-0019
  - ADR-0024
governing_prds:
  - PRD-0007
  - PRD-0008
governing_stories:
  - US-0009
  - US-0010
---

# TASK-0009: Low-cost AWS CDK, Lambda, CloudFront & Neon deploy, Mutmut & Docs

## Summary
Implement `infra/` AWS CDK TypeScript stack (ARM64 Lambda, HTTP API, S3 + CloudFront OAC single-origin routing, SSM SecureString parameters, 14-day CloudWatch log retention, zero VPC/NAT targeting <$2/mo), `scripts/check_mutation_score.py` (>=80% Mutmut kill score on core domain modules), and Diataxis `docs/` (`tutorials/`, `how-to/`, `reference/`, `explanation/`).

## Mutation & Property Scope
Full domain mutation suite (`mutmut`) and CDK template assertions.

## Definition of Done
1. `npm --prefix infra test` (`tsc --noEmit`, `cdk synth`, CDK assertions) passes.
2. `mutmut` achieves >=80% kill score across `core/owner`, `core/pkce`, `library/domain`, `analytics/domain`, and `imports/csv_parser`.
3. `spec-ops docs build` and `spec-ops health` pass with 0 violations and 0 warnings.
