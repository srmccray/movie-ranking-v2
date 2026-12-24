---
id: '0112'
title: "Add uniform API monitoring alarms from platform-cdk"
status: Complete
prs: ["#168"]
created: 2026-12-24
persona: Sam
target_bc: infra
dependencies:
  - TASK-0111
governing_adrs:
  - ADR-0019
  - ADR-0028
governing_prds:
  - PRD-0008
governing_stories:
  - US-0112
---

# TASK-0112: Add uniform API monitoring alarms from platform-cdk

## Summary
This is platform-cdk TASK-0014's additive monitoring PR. Add `ApiMonitoring` from `@srmccray/platform-cdk` to `MovieRankingStack`: `new ApiMonitoring(this, "Monitoring", { serviceName: "movie-ranking-v2", stage, apiFunction, httpApi, alertEmail })`. `alertEmail` is read from the optional `alertEmail` CDK context, and no subscription is created when it is unset.

- **Defaults:** p95 duration over 20 s, API 5XX over 5 per 5 minutes, and a TLS-only topic policy.
- **Missing data:** never alarms, so an idle service stays quiet.
- **Tests:** extend `infra/tests/stack.test.ts` with blackbox template assertions for the topic name `movie-ranking-v2-alarms`, the four alarms, and the conditional subscription.

## Acceptance Criteria

```gherkin
Scenario: ApiMonitoring adds one alarm topic and four alarms and changes nothing else
  Given MovieRankingV2Stack composed from platform-cdk factories
  When Sam adds ApiMonitoring and runs cdk diff against the live stack
  Then the diff adds exactly one SNS topic, its TLS-only topic policy, four CloudWatch alarms, and an email subscription only when alertEmail is set
  And no existing resource is modified, replaced, or deleted
```

## Generative Property Invariants & Mutation Testing Scope
- Invariant: the post-change template's resources are a strict superset of the pre-change resources, and every pre-existing resource is unchanged. Checked by comparing the before/after synth output.
- Mutation testing: n/a in this repository. `ApiMonitoring` is covered by platform-cdk's `tests/monitoring.test.ts`.

## Definition of Done
1. `npm test` passes in `infra/`, and `cdk diff` shows only `[+]` additions for the topic, topic policy, and four alarms. The diff is recorded in the PR.
2. After merge, `deploy.yml` succeeds, the smoke check passes, and the four alarms exist in the `OK` or `INSUFFICIENT_DATA` state.
