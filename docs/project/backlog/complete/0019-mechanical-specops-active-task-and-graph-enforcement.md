---
id: '0019'
title: "Mechanical SpecOps active-task & relational graph enforcement"
status: Complete
prs:
  - "#26"
created: 2026-12-21
persona: Robin
target_bc: core
dependencies:
  - TASK-0014
governing_adrs:
  - ADR-0001
  - ADR-0005
  - ADR-0006
  - ADR-0024
governing_prds:
  - PRD-0007
governing_stories:
  - US-0024
---

# TASK-0019: Mechanical SpecOps active-task & relational graph enforcement

## Summary
Add `scripts/specops_guard.py` (wired into `scripts/ci_invariants.py --all`, local `scripts/hooks/commit-msg`, and `.github/workflows/ci.yml`) so every non-`docs/` commit and PR is mechanically blocked unless it cites an active `status: Complete` task in `docs/project/backlog/refined/`, and CI continuously verifies bidirectional PRD -> Story -> Task -> Persona -> Gherkin graph completeness. Update `AGENTS.md`, `GEMINI.md`, and `docs/reference/cli.md` with the strict SpecOps lifecycle invariant.

## Mutation & Property Scope
`scripts/specops_guard.py`, `tests/features/specops_guardrails.feature`, and `tests/test_specops_guard.py` (`pytest` + `pytest-bdd` blackbox CLI and pure evaluator tests).

## Definition of Done
1. `scripts/specops_guard.py --verify-commit-msg` and `--verify-pr` reject non-`docs/` changes lacking `SpecOps-Task: TASK-XXXX` or citing a `Complete`/`Proposed`/missing task, while permitting `docs/`-only curation commits and active `Refined` tasks.
2. `scripts/ci_invariants.py --all` enforces full SpecOps bidirectional graph integrity (`0` orphan stories/PRDs/tasks).
3. `scripts/hooks/commit-msg` is installed via `scripts/install_hooks.sh` and `.github/workflows/ci.yml` runs `--verify-pr` on all PRs.
