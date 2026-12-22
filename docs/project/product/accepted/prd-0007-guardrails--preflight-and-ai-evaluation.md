---
id: '0007'
title: Guardrails, Preflight and AI Evaluation
status: Accepted
created: 2026-12-20
target_persona: Robin
component: core
---

# PRD-0007 — Guardrails, Preflight and AI Evaluation

## Who this is for

- **Robin**: Strict preflight and evidence-based gating of agent-generated changes.

## What the person cannot do today

- Agent-authored changes need strong, automatic evidence before merge.

## What good looks like

1. Strict preflight identical locally and in CI, sharing conventions with `identity-service` (`ADR-0024`).
2. Blackbox frontdoor and BDD evidence per story; invariants (file limits, lockfile, secret scanning, 4/4 active persona audit).
3. Traceability from persona to PRD to story to task to commit.

## What this does not do

- Manual-only review processes.

## Checkable Outcomes

1. `spec-ops` preflight fails the build on lint, type, test, file-length, lockfile, or secret violations.
2. Every accepted story has an executable scenario.
3. `spec-ops trace` and `spec-ops persona audit` report zero orphaned artifacts and 100% active persona coverage.

## Linked User Stories

- [`US-0009`: Gate agent changes with preflight](../../user_stories/accepted/us-0009-gate-agent-changes-with-preflight.md)
- [`US-0020`: Enforce pre-deploy and supply-chain guardrails](../../user_stories/accepted/us-0020-enforce-pre-deploy-and-supply-chain-guardrails.md)
- [`US-0024`: Enforce active refined SpecOps task on code PRs](../../user_stories/accepted/us-0024-enforce-active-refined-specops-task-on-code-prs.md)
- [`US-0040`: Optimize CI/CD path filtering, native ARM64 builds, parallel caching, and canary DB wakeups](../../user_stories/accepted/us-0040-optimize-cicd-path-filtering-parallelism-and-canary-cost.md)

## Implementing Backlog Tasks

- [`TASK-0001`: Initial Architecture Spike and System Foundation](../../backlog/complete/0001-initial-architecture-spike-and-setup.md)
- [`TASK-0011`: Playwright E2E BDD & WCAG AA accessibility suite](../../backlog/complete/0011-playwright-e2e-bdd-and-wcag-axe-suite.md)
- [`TASK-0009`: Low-cost AWS CDK, Lambda, CloudFront & Neon deploy, Mutmut & Docs](../../backlog/complete/0009-low-cost-cdk-lambda-cloudfront-neon-deploy.md)
- [`TASK-0014`: Guardrails, SQLite VARCHAR parity & supply-chain pinning](../../backlog/complete/0014-guardrails-sqlite-parity-and-supply-chain-pinning.md)
- [`TASK-0019`: Mechanical SpecOps active-task & relational graph enforcement](../../backlog/complete/0019-mechanical-specops-active-task-and-graph-enforcement.md)
- [`TASK-0037`: Optimize CI/CD path gating, native ARM64 builds, parallel caching & canary cost](../../backlog/complete/0037-optimize-cicd-path-gating-arm64-runners-caching-and-canary.md)
