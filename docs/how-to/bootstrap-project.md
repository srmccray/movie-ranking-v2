---
title: "How-To: Work with SpecOps PMaC"
diataxis_type: how-to
---

# How-To: Work with SpecOps PMaC

Movie Ranking v2 enforces Project Management as Code (PMaC) via `specops` and repository guardrails.

## Install Local Git Hooks
```bash
uv run platform-ci hooks install --repo .
```
This installs `pre-commit` (`ruff check`, `ruff format --check`, `platform-ci invariants --all`, backlog isolation) and `commit-msg` (`SpecOps-Task: TASK-XXXX`).

## Pick Up a Refined Task in an Isolated Worktree
```bash
uv run spec-ops health
uv run spec-ops worktree start TASK-XXXX
```
Every non-`docs/` commit must reference an active `status: Refined` task in `docs/project/backlog/refined/` via a `SpecOps-Task: TASK-XXXX` commit trailer. Keep every source/test file under `<400` lines (`<300` lines for `web/src/styles/*.css`) and verify before pushing:
```bash
uv run platform-ci invariants --all
uv run platform-ci supply-chain
uv run platform-ci specops-guard --check-graph
```
