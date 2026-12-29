---
id: '0113'
title: "Deploy MovieRankingOidcRoleStack to apply TASK-0088 least-privilege policies"
status: Complete
created: 2026-12-24
completed: 2026-12-28
persona: Robin
target_bc: infra
dependencies:
  - TASK-0088
governing_adrs:
  - ADR-0011
  - ADR-0019
governing_prds:
  - PRD-0008
governing_stories:
  - US-0088
prs:
  - '#293'
---

# TASK-0113: Deploy MovieRankingOidcRoleStack to apply TASK-0088 least-privilege policies

## Summary
TASK-0088 (#137) narrowed the wildcard CloudFront and IAM resource ARNs on the `movie-ranking-v2-deploy` and `movie-ranking-v2-preflight` roles, but the change only exists in code. `deploy.yml` does not deploy `MovieRankingOidcRoleStack`; it is deployed manually (`docs/how-to/deploy-aws-cdk.md`). The live stack predates the change, so production still runs the broader policies. During the TASK-0111 cutover, `cdk diff MovieRankingOidcRoleStack` showed two in-place `AWS::IAM::Policy` updates on both unmodified `main` and the cutover branch.

## Problem Statement & Context
- This is an operator action on the roles that GitHub Actions uses to deploy. If the narrowed policies are too tight, the next `deploy.yml` run or PR preflight fails, so the deploy should be tested right after the stack update.
- Rollback: redeploy the previous template from CloudFormation, or revert the policy change and redeploy the stack.

## Acceptance Criteria (draft, refine before scheduling)
```gherkin
Scenario: Live OIDC roles match the least-privilege code with no replacements
  Given cdk diff MovieRankingOidcRoleStack shows only the in-place AWS::IAM::Policy updates from TASK-0088
  When the operator runs npx --prefix infra cdk deploy MovieRankingOidcRoleStack after platform-ci aws-preflight --fail-on-replacement passes
  Then a follow-up cdk diff MovieRankingOidcRoleStack reports no differences
  And the next PR's deploy / pr-aws-preflight and the next main deploy.yml run both succeed under the narrowed roles
```

## Definition of Done (Blackbox Frontdoor TDD)
1. The redacted `cdk diff` before deploy shows 2 in-place policy updates, 0 replacements and 0 deletions, and is recorded on the task.
2. `cdk diff` after deploy shows no differences, and one `pr-aws-preflight` run and one `deploy.yml` run succeed.
3. `platform-ci smoke-check --base-url https://movies.stephenmccray.com --check-db` passes.

## Verification Evidence
- Pre-deploy `cdk diff MovieRankingOidcRoleStack`: 2 in-place `AWS::IAM::Policy` updates (`GitHubActionsDeployRoleDefaultPolicy3AC475A7`, `GitHubActionsPreflightRoleDefaultPolicyFC4F21D7`) scoping `sts:AssumeRole` to `cdk-hnb659fds-*`, `iam:GetPolicy*` to `policy/movie-ranking-v2-*`, and `ssm:GetParameter` to `parameter/cdk-bootstrap/hnb659fds/*` (0 replacements, 0 deletions).
- Post-deploy `cdk diff MovieRankingOidcRoleStack`: `Number of stacks with differences: 0`.
- `uv run platform-ci smoke-check --base-url https://movies.stephenmccray.com --check-db`: PASS (`healthz` 200, `spa_html` 200).
- `PR #293` (`pr-aws-preflight` & `CI Quality Gate`): PASS under the narrowed OIDC preflight role.
