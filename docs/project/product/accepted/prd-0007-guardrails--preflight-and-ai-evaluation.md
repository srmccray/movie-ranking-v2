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
- [`US-0074`: Register Alembic ORM metadata, enforce SQLite foreign keys, and add composite DB indexes and CHECK constraints](../../user_stories/accepted/us-0074-register-alembic-orm-metadata-enforce-sqlite-foreign-keys-and-add-composite-db-constraints.md)
- [`US-0083`: Unify backend auth, BDD, and Hypothesis test fixtures and split near-limit drilldown property suite](../../user_stories/accepted/us-0083-unify-backend-auth-bdd-and-hypothesis-test-fixtures-and-split-near-limit-property-suite.md)
- [`US-0084`: Unify frontend Vitest and Playwright factories and decompose near-limit test suites](../../user_stories/accepted/us-0084-unify-frontend-vitest-and-playwright-factories-and-decompose-near-limit-test-suites.md)
- [`US-0085`: Synchronize DDD purity and mutmut domain scopes, score suspicious mutants, and expand local CI gates](../../user_stories/accepted/us-0085-synchronize-ddd-purity-and-mutmut-domain-scopes-score-suspicious-mutants-and-expand-local-gates.md)
- [`US-0086`: Enforce CDK replacement preflight, add .dockerignore, harden Dockerfile SHA parity, and deduplicate workflows](../../user_stories/accepted/us-0086-enforce-cdk-replacement-preflight-dockerignore-dockerfile-sha-parity-and-workflow-deduplication.md)
- [`US-0109`: Migrate CI guardrails, hooks, and ci.yml to SHA-pinned platform-ci](../../user_stories/accepted/us-0109-migrate-ci-guardrails-and-hooks-to-platform-ci.md)
- [`US-0115`: Retire local re-tests of platform-ci internals and keep repo-compliance tests](../../user_stories/accepted/us-0115-retire-local-re-tests-of-platform-ci-internals.md)
- [`US-0116`: Bump platform-ci pin, configure repo pre-push hook, and retire dead hook and CI config](../../user_stories/accepted/us-0116-bump-platform-ci-configure-pre-push-and-retire-dead-hook-config.md)
- [`US-0117`: Sync AGENTS.md, GEMINI.md, and .agents skills with platform-ci and platform-cdk](../../user_stories/accepted/us-0117-sync-agent-rules-and-skills-with-platform-ci-and-platform-cdk.md)
- [`US-0119`: Bump platform-ci to 6c37191 so the PR cdk diff gate checks a real diff](../../user_stories/accepted/us-0119-bump-platform-ci-to-6c37191-for-real-pr-cdk-diff.md)
- [`US-0120`: Adopt the platform-ci AGENTS.md block and sync GEMINI.md and the operating manual](../../user_stories/accepted/us-0120-adopt-platform-ci-agents-block-and-sync-gemini.md)

## Implementing Backlog Tasks

- [`TASK-0001`: Initial Architecture Spike and System Foundation](../../backlog/complete/0001-initial-architecture-spike-and-setup.md)
- [`TASK-0011`: Playwright E2E BDD & WCAG AA accessibility suite](../../backlog/complete/0011-playwright-e2e-bdd-and-wcag-axe-suite.md)
- [`TASK-0009`: Low-cost AWS CDK, Lambda, CloudFront & Neon deploy, Mutmut & Docs](../../backlog/complete/0009-low-cost-cdk-lambda-cloudfront-neon-deploy.md)
- [`TASK-0014`: Guardrails, SQLite VARCHAR parity & supply-chain pinning](../../backlog/complete/0014-guardrails-sqlite-parity-and-supply-chain-pinning.md)
- [`TASK-0019`: Mechanical SpecOps active-task & relational graph enforcement](../../backlog/complete/0019-mechanical-specops-active-task-and-graph-enforcement.md)
- [`TASK-0037`: Optimize CI/CD path gating, native ARM64 builds, parallel caching & canary cost](../../backlog/complete/0037-optimize-cicd-path-gating-arm64-runners-caching-and-canary.md)
- [`TASK-0074`: Register Alembic ORM metadata, enforce SQLite FK parity, add composite DB indexes & CHECK constraints, and harden concurrent upserts](../../backlog/complete/0074-register-alembic-metadata-sqlite-fk-parity-and-composite-indexes-check-constraints.md)
- [`TASK-0083`: Unify backend test fixtures (LocalIssuer auth client, Python 3.13+ async BDD runner, Hypothesis strategies) and split 388L drilldown properties](../../backlog/complete/0083-unify-backend-test-fixtures-async-bdd-runner-hypothesis-strategies-and-split-drilldown-tests.md)
- [`TASK-0084`: Unify frontend Vitest & Playwright factories/helpers and decompose App.test.tsx (381L) & AnalyticsDrilldown.test.tsx (364L)](../../backlog/complete/0084-unify-vitest-and-playwright-test-factories-and-decompose-near-limit-frontend-tests.md)
- [`TASK-0085`: Sync DDD purity & mutmut scopes (dashboard_sections.py), score suspicious mutants, and expand local CI gates](../../backlog/complete/0085-sync-ddd-purity-and-mutmut-scopes-score-suspicious-mutants-and-expand-local-ci-gates.md)
- [`TASK-0086`: Harden CI/CD (--fail-on-replacement), add .dockerignore, enforce Dockerfile hash/SHA parity, and expand CDK stack.test.ts](../../backlog/complete/0086-harden-cicd-replacement-gate-dockerignore-supply-chain-sha-parity-and-cdk-stack-tests.md)
- [`TASK-0109`: Migrate CI guardrails, git hooks, and ci.yml onto SHA-pinned platform-ci](../../backlog/complete/0109-migrate-ci-guardrails-and-hooks-onto-sha-pinned-platfo.md)
- [`TASK-0115`: Retire local re-tests of platform-ci internals and keep repo-compliance tests](../../backlog/complete/0115-retire-local-re-tests-of-platform-ci-internals.md)
- [`TASK-0116`: Bump platform-ci pin, configure repo pre-push hook, and retire dead hook and CI config](../../backlog/complete/0116-bump-platform-ci-configure-pre-push-and-retire-dead-hook-config.md)
- [`TASK-0117`: Sync AGENTS.md, GEMINI.md, and .agents skills with platform-ci and platform-cdk](../../backlog/complete/0117-sync-agent-rules-and-skills-with-platform-ci-and-platform-cdk.md)
- [`TASK-0119`: Bump platform-ci to 6c37191 so the PR cdk diff gate checks a real diff](../../backlog/complete/0119-bump-platform-ci-to-6c37191-for-real-pr-cdk-diff.md)
- [`TASK-0120`: Adopt the platform-ci AGENTS.md block and sync GEMINI.md and the operating manual](../../backlog/complete/0120-adopt-platform-ci-agents-block-and-sync-gemini.md)
- [`TASK-0132`: Adopt tagged first-party releases and auto-merged pin bumps](../../backlog/complete/0132-adopt-tagged-first-party-releases-and-auto-merged-p.md)
- [`TASK-0133`: Document release-driving commit messages and automated pin bumps for agents](../../backlog/complete/0133-document-release-driving-commit-messages-and-automa.md)
- [`TASK-0134`: Run pr-aws-preflight on every PR and keep auto-merge pin PRs up to date](../../backlog/complete/0134-run-pr-aws-preflight-on-every-pr-and-keep-auto-merg.md)
