---
title: "How-To: Work with SpecOps PMaC"
diataxis_type: how-to
---

# How-To: Work with SpecOps PMaC

Movie Ranking v2 enforces Project Management as Code (PMaC) via `specops` and repository guardrails.

## Install Local Git Hooks
```bash
./scripts/install_hooks.sh
```
This wires `scripts/hooks/pre-commit` (`ruff check`, `ruff format --check`, `ci_invariants.py --all`, backlog isolation) and `scripts/hooks/commit-msg` (`SpecOps-Task: TASK-XXXX`).

## Pick Up a Refined Task in an Isolated Worktree
```bash
uv run spec-ops health
uv run spec-ops worktree start TASK-XXXX
```
Every non-`docs/` commit must reference an active `status: Refined` task in `docs/project/backlog/refined/` via a `SpecOps-Task: TASK-XXXX` commit trailer. Keep every source/test file under `<400` lines (`<300` lines for `web/src/styles/*.css`) and verify before pushing:
```bash
uv run python scripts/ci_invariants.py --all
uv run python scripts/specops_guard.py --check-graph
```
