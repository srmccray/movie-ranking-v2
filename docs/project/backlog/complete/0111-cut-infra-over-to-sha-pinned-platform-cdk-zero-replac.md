---
id: '0111'
title: "Cut infra over to SHA-pinned platform-cdk with zero replacements"
status: Complete
prs: ["#167"]
created: 2026-12-24
persona: Sam
target_bc: infra
governing_adrs:
  - ADR-0019
  - ADR-0027
  - ADR-0028
governing_prds:
  - PRD-0008
governing_stories:
  - US-0111
---

# TASK-0111: Cut infra over to SHA-pinned platform-cdk with zero replacements

## Summary
Replace the hand-written CDK constructs in `infra/lib/` with `@srmccray/platform-cdk` v0.1.0 (`3884a30dc09cfa2dc8f21c56947c4fb09e1250a1`, ADR-0028). This is platform-cdk TASK-0014's infra-only swap PR.

1. **Pin**: add `"@srmccray/platform-cdk": "git+https://github.com/srmccray/platform-cdk.git#3884a30dc09cfa2dc8f21c56947c4fb09e1250a1"` to `infra/package.json` `dependencies`, then refresh `package-lock.json` with `npm install --ignore-scripts`. `.npmrc` keeps `ignore-scripts=true`.
2. **Swap**:
   - `lib/movie-ranking-stack.ts` composes `createSiteBucket`, `createApiRepository({ lambdaFunctionNamePattern: false })` and `createContainerFunction`:
     - `ecr` code with `imageTagOrDigest`
     - `log-group` logging, `TWO_WEEKS`
     - `timeout: 15s`, `retainVersions: true`
     - `lambdaServicePullPattern: "movie-ranking-v2-api*"`
   - It then adds `createEdgeRouting` (default routes and the `fn-split` origin) and `emitStandardOutputs`. The class name, props and public fields are unchanged.
   - `bin/app.ts` uses `GitHubOidcRoleStack` with the same stack id.
   - Delete `lib/deploy-role.ts`, `lib/domain.ts` and `lib/edge-routing.ts`.
   - Port `tests/stack.test.ts` to `GitHubOidcRoleStack`.
3. **Verify**:
   - Synthesize both stacks before and after with the deploy context (`domainName`, `hostedZoneId`), for `prod` and a non-prod stage. Templates must be identical apart from CDK `Metadata`.
   - Run `cdk diff MovieRankingV2Stack MovieRankingOidcRoleStack` and `platform-ci aws-preflight --check-diff-file … --fail-on-replacement`.
   - Record both results, with the account ID redacted, in the PR.

Known baseline: the live `MovieRankingOidcRoleStack` predates TASK-0088's least-privilege tightening, so `cdk diff` shows two in-place `AWS::IAM::Policy` updates on **both** unmodified `main` and this branch. Those updates are not part of this cutover. That stack is deployed manually (`docs/how-to/deploy-aws-cdk.md`), and deploying it is a separate operator decision.

## Acceptance Criteria

```gherkin
Scenario: The platform-cdk swap synthesizes identical templates and a zero-replacement live diff
  Given infra/package.json pins @srmccray/platform-cdk by git+https 40-char SHA under ignore-scripts=true
  When Sam synthesizes both stacks before and after the swap with the same context and runs cdk diff against the live stacks
  Then every resource, property, and output is unchanged apart from CDK Metadata
  And platform-ci aws-preflight --fail-on-replacement reports zero replacements and zero deletions
```

## Generative Property Invariants & Mutation Testing Scope
- Invariant: for every stage, the post-swap template equals the pre-swap template once CDK `Metadata` is ignored. Checked by the before/after synth comparison for `prod` and a non-prod stage.
- Mutation testing: n/a. The constructs live in platform-cdk, whose consumer-parity and mutation suites cover them. This repository keeps blackbox `infra/tests/stack.test.ts` assertions on the synthesized templates.

## Definition of Done
1. `npm test` (typecheck and CDK assertions) passes in `infra/`, along with `uv run platform-ci supply-chain` and `uv run platform-ci invariants --all`.
2. The PR records identical before/after synth results and a 0-replacement, 0-deletion `cdk diff` for both stacks.
3. After merge, `deploy.yml` succeeds and `uv run platform-ci smoke-check --base-url https://movies.stephenmccray.com --check-db` passes.
