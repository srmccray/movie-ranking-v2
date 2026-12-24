---
id: '0117'
title: "Sync AGENTS.md, GEMINI.md, and .agents skills with platform-ci and platform-cdk"
status: Accepted
created: 2026-12-24
persona: "Robin"
target_bc: "core"
feature: "FEAT-CI-117"
governing_prd: "PRD-0007"
scenarios:
  - "Every agent rule file prescribes the same preflight as specops.toml"
  - "Agent rule files reference only commands that exist"
  - "Upstream-first shared-platform rule is visible to every agent"
---

# US-0117 — Sync AGENTS.md, GEMINI.md, and .agents skills with platform-ci and platform-cdk

## Governing PRD
- [`PRD-0007: Guardrails, Preflight and AI Evaluation`](../../product/accepted/prd-0007-guardrails--preflight-and-ai-evaluation.md)

## User Story

**As a** Robin,
**I want** Antigravity, Claude Code and any other agent to read the same preflight commands, existing CLI subcommands, and an explicit upstream-first rule for platform-ci and platform-cdk,
**So that** agents don't skip the shared gates, call commands that don't exist, or re-copy shared CI and CDK code into this repo.

## Acceptance Criteria

```gherkin
Scenario: Every agent rule file prescribes the same preflight as specops.toml
  Given specops.toml [quality] preflight
  When reading AGENTS.md, GEMINI.md, docs/operating-manual.md and .agents/skills/**
  Then each preflight list matches specops.toml or links to it, and none omits the platform-ci gates

Scenario: Agent rule files reference only commands that exist
  Given the spec-ops and platform-ci CLIs at their pinned versions
  When extracting every `uv run spec-ops ...` and `uv run platform-ci ...` command from AGENTS.md, GEMINI.md and .agents/skills/**
  Then each one resolves under --help (no `worktree create`), and none references a retired local script

Scenario: Upstream-first shared-platform rule is visible to every agent
  Given the CUSTOM INVARIANTS block in AGENTS.md and the GEMINI.md invariant list
  When an agent reads either file
  Then both state the upstream-first platform-ci/platform-cdk rule, the release-SHA-only platform-cdk pin, the never-bootstrap-without---check rule, and use repo-qualified platform-ci ADR IDs
  And docs/operating-manual.md matches AGENTS.md below the title
```
