---
id: '0109'
title: "Migrate CI guardrails, hooks, and ci.yml to SHA-pinned platform-ci"
status: Accepted
created: 2026-12-23
persona: "Robin"
target_bc: "core"
feature: "FEAT-CI-109"
governing_prd: "PRD-0007"
scenarios:
  - "Dev-only SHA-pinned platform-ci enforces invariants without entering production exports"
  - "ci.yml uses SHA-pinned platform-ci composite actions and preserves required status checks"
---

# US-0109 — Migrate CI guardrails, hooks, and ci.yml to SHA-pinned platform-ci

## Governing PRD
- [`PRD-0007: Guardrails, Preflight and AI Evaluation`](../../product/accepted/prd-0007-guardrails--preflight-and-ai-evaluation.md)

## User Story

**As a** Robin,
**I want** `movie-ranking-v2` to enforce DDD, file-length, CSS, supply-chain, branch-protection, and SpecOps graph/PR guardrails via the dev-only SHA-pinned `platform-ci` CLI and composite actions,
**So that** shared CI/CD rules stay synchronized across repositories without bloating production Lambda runtime dependencies.

## Acceptance Criteria

```gherkin
Scenario: Dev-only SHA-pinned platform-ci enforces invariants without entering production exports
  Given platform-ci is pinned by 40-char commit SHA in dev dependencies and configured in pyproject.toml
  When running platform-ci invariants, supply-chain, and specops-guard CLI checks and exporting no-dev requirements
  Then all repository guardrails pass and platform-ci is absent from production exports

Scenario: ci.yml uses SHA-pinned platform-ci composite actions and preserves required status checks
  Given ci.yml references srmccray/platform-ci composite actions by 40-char commit SHA
  When inspecting ci.yml and git hooks configuration
  Then SpecOps Invariant & Health Check, ARM64 runners, Playwright cache, and npm cache are preserved
```
