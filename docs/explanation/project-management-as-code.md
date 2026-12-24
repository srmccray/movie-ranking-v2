---
title: Project Management as Code (PMaC)
diataxis_type: explanation
---

# Project Management as Code (PMaC)

Movie Ranking v2 uses SpecOps to version-lock all project specifications directly in git alongside implementation code.

## Why Specification as Code?
1. **Zero Context Drift**: Personas, PRDs, ADRs, BDD user stories, and backlog tasks live in the exact same git commit history as implementation code and are verified mechanically by `uv run platform-ci specops-guard --check-graph`.
2. **Thin Vertical Slicing & Backlog Isolation**: Features are built through single-pass vertical slices in isolated `.worktrees/task-XXXX` branches (`ADR-0005`), keeping `docs/project/backlog/` transitions cleanly separated on `main`.
3. **Hard Anti-Rot Invariants**: Source, test, script, and infrastructure files remain under `<400` lines (`<500` hard limit, `<300` lines for `web/src/styles/*.css`), pure domain modules import zero infrastructure (`[tool.mutmut] only_mutate`), and every non-`docs/` commit cites an active `Refined` task (`SpecOps-Task: TASK-XXXX`).
