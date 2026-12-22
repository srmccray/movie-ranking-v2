---
id: '0040'
title: "Optimize CI/CD path filtering, native ARM64 builds, parallel caching, and canary DB wakeups"
status: Accepted
created: 2026-12-21
persona: "Robin"
target_bc: "core"
feature: "FEAT-CORE-40"
governing_prd: "PRD-0007"
scenarios:
  - "SpecOps and documentation-only changes run fast invariant checks without triggering AWS deploy workflows"
  - "Code pull requests run parallel cached CI jobs with native ARM64 container builds and cost-aware canary probes"
---

# US-0040 — Optimize CI/CD path filtering, native ARM64 builds, parallel caching, and canary DB wakeups

## Governing PRD
- [`PRD-0007: Guardrails, Preflight and AI Evaluation`](../../product/accepted/prd-0007-guardrails--preflight-and-ai-evaluation.md)

## User Story

**As a** Robin,
**I want** documentation/SpecOps-only changes to skip AWS deploy pipelines and run a fast invariant gate while code PRs use parallel cached CI jobs, native `ubuntu-24.04-arm` container builds, and Neon scale-to-zero–friendly canary probes,
**So that** SpecOps curation PRs land in ~30 seconds, code PRs run ~3–4x faster without duplicate work, and Neon Postgres stays scaled to zero between user sessions.

## Acceptance Criteria

```gherkin
Scenario: SpecOps and documentation-only changes run fast invariant checks without triggering AWS deploy workflows
  Given a pull request or push to main modifies only docs/** or *.md files
  When GitHub Actions evaluates deploy.yml and ci.yml
  Then deploy.yml is not triggered at all and ci.yml executes the required SpecOps Invariant & Health Check gate (uv lock --check, ci_invariants.py --all, specops_guard.py) without booting Postgres, Playwright, CDK, or Docker
```

```gherkin
Scenario: Code pull requests run parallel cached CI jobs with native ARM64 container builds and cost-aware canary probes
  Given a pull request modifies application, web, or infra code
  When ci.yml, deploy.yml, and canary.yml run
  Then ci.yml cancels superseded runs via concurrency, caches npm and Playwright browsers, runs backend/frontend/CDK/native ubuntu-24.04-arm container jobs in parallel without QEMU or duplicate PR test-and-verify in deploy.yml, and canary.yml avoids hourly Neon database wakeups
```
