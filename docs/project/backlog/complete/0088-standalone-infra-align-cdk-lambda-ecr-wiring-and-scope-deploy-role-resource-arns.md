---
id: '0088'
title: "Standalone Infra: Align CDK ApiFunction ECR image wiring and tighten deploy-role.ts resource ARNs"
status: Complete
prs: ["#137"]
created: 2026-12-22
persona: Robin
target_bc: infra
dependencies:
  - TASK-0086
governing_adrs:
  - ADR-0011
  - ADR-0019
governing_prds:
  - PRD-0008
governing_stories:
  - US-0088
---

# TASK-0088: Standalone Infra: Align CDK ApiFunction ECR image wiring and tighten deploy-role.ts resource ARNs

## Summary
Isolated infrastructure-only change (per Custom Invariant #4):
1. **Align `ApiFunction` ECR Wiring (`infra/lib/movie-ranking-stack.ts`)**: Eliminate duplicate CDK bootstrap `DockerImageCode.fromImageAsset` container builds by wiring `ApiFunction` cleanly to the dedicated `movie-ranking-v2-api` ECR repository used by `deploy.yml`.
2. **Scope `deploy-role.ts` Resource ARNs (`infra/lib/deploy-role.ts`)**: Tighten wildcard CloudFront distribution and IAM policy resource ARNs for `deployRole` and `preflightRole`.

## Definition of Done
1. `infra` Jest/Vitest `stack.test.ts`, `cdk synth`, and `simulate_deploy_iam.py --fail-on-replacement` pass with zero unintended replacements.
