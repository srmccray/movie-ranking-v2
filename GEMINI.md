# Antigravity Operating Rules — movie-ranking

Welcome to **movie-ranking**, governed by **SpecOps** Project Management as Code (PMaC).

## Hard Invariants
1. **File Length Limit (<500 lines)**: All source and test files must remain strictly under 500 lines. Proactive refactoring warnings trigger at >=400 lines. (ADR-0002)
2. **Blackbox Frontdoor Verification**: Verify behavior exclusively through public frontdoor interfaces (CLI, public APIs). No private mocks or internal backdoors. (ADR-0003)
3. **Strict Backlog Isolation**: Never modify files in `docs/project/backlog/` on task branches. Transitions are synchronized centrally upon integration. (ADR-0005)
4. **UV Workspace**: Always use `uv run pytest` and `uv run spec-ops ...`. Never invoke system pip.
5. **Specification as Code**: Specifications live under `docs/project/` with YAML frontmatter. (ADR-0001)
6. **Strict SpecOps Lifecycle Gate**: Every non-`docs/` implementation branch, commit, or PR must cite an active `status: Refined` task in `docs/project/backlog/refined/` via `SpecOps-Task: TASK-XXXX`. Reusing `Complete` or `Proposed` task IDs is blocked by `commit-msg` and CI (`uv run platform-ci specops-guard`).
7. **SpecOps Worktree & Live Fleet Telemetry**: Execute engineering tasks in `.worktrees/task-XXXX` (`uv run spec-ops worktree start TASK-XXXX`) and maintain `.specops/worker.json` lifecycle states (`Executing` -> `Running Preflight` -> `Awaiting CI`) for `spec-ops worker --telemetry` and the Lead Console.
8. **Single-Commit Candidate Backlog Batching**: Submit candidate backlog additions/updates as one single atomic `docs/` commit and PR rather than per-task commits.

- **Executable BDD Scenarios (ADR-0006)**: Acceptance tests execute Gherkin scenarios via `pytest-bdd` through public frontdoors without mock backdoors.
- **Domain-Driven Design (ADR-0007)**: Code is segmented into explicit bounded contexts with pure domain models isolated from infrastructure.
- **Property Testing & Mutation (ADR-0009)**: Generative property tests (`@given`) verify domain invariants; domain modules target >=80% mutation kill score.

## Available Slash Commands
- `/curate`: Perform JIT backlog refinement and buffer alignment (`uv run spec-ops curate`).
- `/health`: Inspect file length limits, proactive warnings, and backlog priority sync (`uv run spec-ops health`).
- `/worker`: Execute next ready backlog task in an isolated git worktree (`uv run spec-ops worker`).

## Preflight Verification
Always run before concluding work:
- `uv run spec-ops health`
- `uv run pytest`
- `uv lock --check`

Consult `AGENTS.md` for the full system constitution and definition of done.
