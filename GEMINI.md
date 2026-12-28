# Antigravity Operating Rules — movie-ranking

Welcome to **movie-ranking**, governed by **SpecOps** Project Management as Code (PMaC).

## Hard Invariants
1. **File Length Limit (<500 lines)**: All source and test files must remain strictly under 500 lines. Proactive refactoring warnings trigger at >=400 lines. Enforced by `uv run platform-ci invariants --all` (hooks and CI) and `uv run spec-ops health`. (ADR-0002)
2. **Blackbox Frontdoor Verification**: Verify behavior exclusively through public frontdoor interfaces (CLI, public APIs). No private mocks or internal backdoors. (ADR-0003)
3. **Strict Backlog Isolation**: Never modify files in `docs/project/backlog/` on task branches. Transitions are synchronized centrally upon integration. (ADR-0005)
4. **UV Workspace**: Always use `uv run pytest` and `uv run spec-ops ...`. Never invoke system pip.
5. **Specification as Code**: Specifications live under `docs/project/` with YAML frontmatter. (ADR-0001)
6. **Strict SpecOps Lifecycle Gate**: Every non-`docs/` implementation branch, commit, or PR must cite an active `status: Refined` task in `docs/project/backlog/refined/` via `SpecOps-Task: TASK-XXXX`. Reusing `Complete` or `Proposed` task IDs is blocked by the managed `commit-msg` hook (`platform-ci specops-guard --verify-commit-msg`) and CI (`--verify-pr`); the `spec-ops worktree finish` integration commit that completes its own task passes.
7. **SpecOps Worktree & Live Fleet Telemetry**: Execute engineering tasks in `.worktrees/task-XXXX` (`uv run spec-ops worktree start TASK-XXXX`) and maintain `.specops/worker.json` lifecycle states (`Executing` -> `Running Preflight` -> `Awaiting CI`) for `spec-ops worker --telemetry` and the Lead Console.
8. **Single-Commit Candidate Backlog Batching**: Submit candidate backlog additions/updates as one single atomic `docs/` commit and PR rather than per-task commits.
9. **Shared Platform, Upstream-First**: CI gates, hooks, reusable workflows and composite actions come from `srmccray/platform-ci`; CDK constructs come from `srmccray/platform-cdk` (ADR-0027, ADR-0028). Never re-add local copies. Change upstream first, then bump the 40-char SHA in a dedicated PR: one platform-ci SHA everywhere, `platform-ci hooks install --repo .` after each bump, platform-cdk only at SHAs from its `docs/reference/releases.md`, and a 0-replacement `cdk diff`. Write upstream ADRs repo-qualified ("platform-ci ADR-0014"); their numbers collide with ours.
10. **Never run `platform-ci bootstrap --force`**: it overwrites the customized workflow callers, `dependabot.yml` and `Dockerfile`. `--check` and `--dry-run` are always safe; their only expected drift is those customized files. A plain `bootstrap` writes only `AGENTS.md`: it keeps the `CUSTOM INVARIANTS` block and refreshes the upstream-owned `platform-ci:begin/end` rules (never edit those by hand). Mirror any `AGENTS.md` change to `docs/operating-manual.md` and this file.
11. **Upstream platform-ci Rules (managed in `AGENTS.md` by `bootstrap`)**:
   - **Zero-Runtime-Bloat Stdlib CI (`platform-ci ADR-0013`)**: Keep `platform-ci` strictly in dev dependencies.
   - **Immutable Supply-Chain Pinning (`platform-ci ADR-0014`)**: Pin Actions to 40-char SHAs and images to `@sha256:` digests.
   - **Upstream-First Polyrepo Contracts (`platform-ci ADR-0015`)**: Consume `platform-ci` reusable workflows by 40-char SHA.
   - **Automated First-Party Pin Bumps (`platform-ci ADR-0016`)**: Use conventional commits and `bump-pins.yml` with `first_party_owners`.

- **Executable BDD Scenarios (ADR-0006)**: Acceptance tests execute Gherkin scenarios via `pytest-bdd` through public frontdoors without mock backdoors.
- **Domain-Driven Design (ADR-0007)**: Code is segmented into explicit bounded contexts with pure domain models isolated from infrastructure.
- **Property Testing & Mutation (ADR-0009)**: Generative property tests (`@given`) verify domain invariants; domain modules target >=80% mutation kill score.

## Available Slash Commands
- `/curate`: Perform JIT backlog refinement and buffer alignment (`uv run spec-ops curate`).
- `/health`: Inspect file length limits, proactive warnings, and backlog priority sync (`uv run spec-ops health`).
- `/worker`: Execute next ready backlog task in an isolated git worktree (`uv run spec-ops worker`).

## Preflight Verification
Always run the canonical list in `specops.toml` `[quality] preflight` before concluding work (CI runs the same gates; the managed `pre-commit`/`pre-push` hooks run the Python half):
- `uv lock --check`
- `uv run platform-ci invariants --all`
- `uv run platform-ci supply-chain`
- `uv run platform-ci specops-guard --check-graph`
- `uv run spec-ops health`
- `uv run ruff check src tests scripts alembic`
- `uv run ruff format --check src tests scripts alembic`
- `uv run mypy src scripts`
- `uv run pytest`
- `npm --prefix web run lint`
- `npm --prefix web run typecheck`
- `npm --prefix web run test`
- `npm --prefix infra test`

Work tasks in `.worktrees/task-XXXX` via `uv run spec-ops worktree start TASK-XXXX` and integrate via `uv run spec-ops worktree finish --task-id TASK-XXXX` or a `feat/TASK-XXXX` PR.

Consult `AGENTS.md` for the full system constitution and definition of done.
