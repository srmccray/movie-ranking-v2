---
id: '0118'
title: "Wire the API alarm email through the reusable deploy so alarms reach a subscriber"
status: Complete
prs: ["#176"]
created: 2026-12-24
persona: Sam
target_bc: infra
dependencies:
  - TASK-0112
  - TASK-0116
governing_adrs:
  - ADR-0019
  - ADR-0028
governing_prds:
  - PRD-0008
governing_stories:
  - US-0118
---

# TASK-0118: Wire the API alarm email through the reusable deploy so alarms reach a subscriber

## Summary
TASK-0112 added platform-cdk `ApiMonitoring` (SNS topic plus Lambda errors, throttles, p95 duration and API 5XX alarms), but nobody receives them. `MovieRankingStack` reads `props.alertEmail` or the `alertEmail` CDK context, and `deploy.yml` passes neither. So the live topic has no subscription.

identity-service's `infra/bin/infra.ts` already falls back to `process.env.ALERT_EMAIL` (its `deploy.yml` doesn't pass `alert-email` either, which is worth checking there too), and platform-ci's `reusable-deploy-serverless.yml` (from `1745ef1`, picked up by TASK-0116) exports `ALERT_EMAIL` from an `alert-email` input to both `cdk diff` and `cdk deploy`.

Scope (standalone infra PR, per custom invariant 4):
1. Add an `ALERT_EMAIL` environment fallback in `infra/bin/app.ts` (context → env → unset), matching identity-service.
2. Pass `alert-email: ${{ vars.ALERT_EMAIL }}` in `deploy.yml`. The address is a repo **variable**, never committed (Security invariant 1).
3. Extend the existing `ApiMonitoring` test in `infra/tests/stack.test.ts`, which covers the context path, to cover the env path: with `ALERT_EMAIL` set, the topic has exactly one `email` subscription. Unset, it has none.
4. The operator sets `vars.ALERT_EMAIL` and confirms the SNS subscription email after the first deploy.

## Acceptance Criteria
```gherkin
Scenario: Alarm topic gets an email subscription only when ALERT_EMAIL is configured
  Given MovieRankingV2Stack synthesized with ALERT_EMAIL set in the environment
  When inspecting the template
  Then the ApiMonitoring topic has one AWS::SNS::Subscription with Protocol email
  And synthesizing without ALERT_EMAIL produces no subscription

Scenario: Adding the subscription is purely additive in production
  Given the PR's cdk diff MovieRankingV2Stack
  When platform-ci aws-preflight --fail-on-replacement runs
  Then the diff adds one AWS::SNS::Subscription with 0 replacements and 0 deletions
```

## Generative Property Invariants & Mutation Testing Scope
- Invariant: the post-change template's resources are the pre-change resources plus at most one `AWS::SNS::Subscription`, and every pre-existing resource is unchanged (before/after synth comparison and `cdk diff`).
- Mutation testing: n/a in this repository. `ApiMonitoring` is covered by platform-cdk's `tests/monitoring.test.ts`.

## Definition of Done (Blackbox Frontdoor TDD)
1. `npm --prefix infra test` and `cdk synth --all` pass, and the redacted PR `cdk diff` shows 1 added subscription, 0 replacements and 0 deletions.
2. After the merge deploy, the subscription is confirmed (`aws sns list-subscriptions-by-topic` shows a non-pending ARN).
3. `platform-ci smoke-check --base-url https://movies.stephenmccray.com --check-db` passes.
