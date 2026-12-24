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
This installs three managed hooks, which clear inherited `GIT_DIR`-style variables before running anything else:
- `pre-commit`: backlog isolation (ADR-0005), `uv lock --check` when `uv.lock`/`pyproject.toml` are staged, `bash -n` on staged shell scripts, and `platform-ci invariants --all`, `supply-chain` and `specops-guard --check-graph`.
- `commit-msg`: requires a `SpecOps-Task: TASK-XXXX` trailer naming a Refined task on non-`docs/` commits (the `spec-ops worktree finish` integration commit that completes its own task also passes).
- `pre-push`: the commands in `[tool.platform_ci.hooks] pre_push` in `pyproject.toml`: `uv lock --check`, ruff check and format over `src tests scripts alembic`, `mypy src scripts`, and `pytest`.

Re-run it after every platform-ci pin bump. `uv run platform-ci hooks --check --repo .` reports drift.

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
