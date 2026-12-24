---
id: '0116'
title: "Bump platform-ci pin, configure repo pre-push hook, and retire dead hook and CI config"
status: Accepted
created: 2026-12-24
persona: "Robin"
target_bc: "core"
feature: "FEAT-CI-116"
governing_prd: "PRD-0007"
scenarios:
  - "All platform-ci references share one post-TASK-0022 SHA"
  - "Integration commits from spec-ops worktree finish pass the commit-msg hook"
  - "pre-push mirrors the repo's Python preflight"
---

# US-0116 — Bump platform-ci pin, configure repo pre-push hook, and retire dead hook and CI config

## Governing PRD
- [`PRD-0007: Guardrails, Preflight and AI Evaluation`](../../product/accepted/prd-0007-guardrails--preflight-and-ai-evaluation.md)

## User Story

**As a** Robin,
**I want** movie-ranking-v2 on a current platform-ci SHA, with a pre-push hook that runs this repo's real Python preflight and no leftover pre-commit or `.github/actions` config,
**So that** worktree integration commits aren't rejected, pushes catch what CI catches, and agents see one hook system instead of two.

## Acceptance Criteria

```gherkin
Scenario: All platform-ci references share one post-TASK-0022 SHA
  Given pyproject.toml, uv.lock and every workflow under .github/workflows
  When running uv run platform-ci supply-chain and grepping for srmccray/platform-ci references
  Then exactly one 40-char platform-ci SHA appears and it contains upstream TASK-0021 and TASK-0022

Scenario: Integration commits from spec-ops worktree finish pass the commit-msg hook
  Given a Refined task completed via uv run spec-ops worktree finish TASK-XXXX
  When the integration commit moves the task to backlog/complete/ with SpecOps-Task: TASK-XXXX
  Then the installed commit-msg hook accepts it

Scenario: pre-push mirrors the repo's Python preflight
  Given [tool.platform_ci.hooks] pre_push in pyproject.toml
  When running uv run platform-ci hooks --check --repo .
  Then it reports OK with no drift and .git/hooks/pre-push runs exactly the configured commands
```
