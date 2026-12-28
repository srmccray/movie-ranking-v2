# movie-ranking Agent Operating Manual

Welcome to **movie-ranking**, managed via **SpecOps**—the opinionated, autonomous Project Management as Code (PMaC) engine for human architects and AI coding assistants.

All specifications, user stories, tasks, and architectural decisions are version-locked directly in git alongside implementation code.

---

## Hard Invariants

These rules are non-negotiable. Autonomous agents and human contributors must follow them without exception:

1. **File Length Limit (<500 lines)**:
   - Source files over ~500 lines are strictly forbidden. Decompose large files into focused, single-responsibility modules.
   - Enforced by `uv run platform-ci invariants --all` (managed `pre-commit` hook and CI, configured in `pyproject.toml` `[tool.platform_ci.invariants]`) and `uv run spec-ops health` (warns proactively at >=400 lines). Governed by ADR-0002.
2. **Blackbox Frontdoor Verification**:
   - Tests must exercise public interfaces (CLI commands, public module entry points, domain models) rather than reaching into private internals or backdoor state manipulation.
   - Governed by ADR-0003.
3. **Strict Backlog Isolation**:
   - Multi-agent workers execute in isolated git worktrees (`.worktrees/<task-id>`) on dedicated task branches (`task/<task-id>` or `feat/<task-id>`).
   - Shared backlog files (`docs/project/backlog/`) must never be modified directly on feature branches; transitions are synchronized upon integration.
   - Governed by ADR-0005.
4. **UV Workspace Package Management**:
   - All Python tools and dependencies are managed through root UV workspace (`uv run pytest`, `uv run spec-ops ...`). Never invoke bare `pip` or create ad-hoc virtual environments.
5. **Specification as Code (PMaC)**:
   - Every requirement, persona, architectural decision, and work item lives under `docs/project/` as Markdown with YAML frontmatter.
   - Governed by ADR-0001.
6. **Executable BDD User Stories & Frontdoor Testing**:
   - User stories in `docs/project/user_stories/accepted/` must provide executable Gherkin scenarios.
   - All acceptance tests must verify observable outcomes without private mock backdoors.
   - Governed by ADR-0006.
7. **Domain-Driven Design (DDD) & Bounded Contexts**:
   - Code is segmented into explicit bounded contexts with pure domain models isolated from infrastructure.
   - Governed by ADR-0007.
8. **Property-Based Testing (Hypothesis) & Mutation Testing (Mutmut)**:
   - Domain models, state machines, parsers, and health algorithms must maintain generative property tests (`@given(...)`).
   - Core domain modules must maintain a minimum 80% mutation kill score under `mutmut`.
   - Governed by ADR-0009.
9. **Security & Supply-Chain Hard Invariants**:
   - Autonomous agents are strictly forbidden from hardcoding credentials, modifying unapproved lockfiles, or executing non-allowlisted shell commands.
   - Enforced by `uv run platform-ci invariants --all` (secret scanning), `uv run platform-ci supply-chain` (SHA/digest/hash/npm pins), and `uv run spec-ops health --security`. Governed by ADR-0010, ADR-0011, and ADR-0012.
10. **Strict SpecOps Lifecycle Gate**:
   - Every non-`docs/` implementation branch, commit, and PR must be backed by a `status: Refined` task in `docs/project/backlog/refined/` cited via `SpecOps-Task: TASK-XXXX`.
   - Reusing `Complete` or `Proposed` task IDs or omitting the trailer is strictly forbidden and mechanically blocked by the managed `commit-msg` hook (`uv run platform-ci specops-guard --verify-commit-msg`) and CI (`uv run platform-ci specops-guard --verify-pr`). The `spec-ops worktree finish` integration commit that moves its own task to `complete/` passes.

---

## Security & Supply-Chain Hard Invariants

These security and supply-chain guardrails are non-negotiable across all autonomous worker streams:
1. **No Hardcoded Credentials**: Autonomous agents are strictly forbidden from hardcoding credentials, API keys, tokens, or high-entropy secrets in source code, tests, or git commits.
2. **Lockfile Immutability**: Autonomous agents are strictly forbidden from modifying unapproved lockfiles (`uv.lock`, `package-lock.json`) without explicit human architectural approval.
3. **Allowlisted Command Execution**: Autonomous agents are strictly forbidden from executing non-allowlisted shell commands outside approved development toolchains.

<!-- BEGIN CUSTOM INVARIANTS -->
4. **Small-PR & Isolated Infra Cutover Discipline**:
   - Keep pull requests narrowly scoped to a single milestone slice or vertical slice so diffs stay easy to review and roll back.
   - Isolate breaking AWS infrastructure cutovers (ECR/Lambda container migrations, CloudFront/API Gateway changes) into standalone infra PRs separate from application feature changes.
5. **Locked Versions & Immutable Digests**:
   - Keep all Python (`uv.lock`), Node (`package-lock.json` + `.npmrc` `ignore-scripts=true` + exact versions), GitHub Actions (40-char commit SHAs), and Docker images (`@sha256:` digests + `--require-hashes` wheels) strictly pinned; keep automated dependency-bump bot PRs disabled (`open-pull-requests-limit: 0`).
6. **SpecOps Worktree & Live Fleet Telemetry Execution**:
   - Execute engineering tasks in isolated git worktrees via `uv run spec-ops worktree start TASK-XXXX` and maintain `.specops/worker.json` lifecycle states (`Executing` -> `Running Preflight` -> `Awaiting CI`) so `uv run spec-ops worker --telemetry` and the Lead Console reflect live execution.
7. **Single-Commit Candidate Backlog Batching**:
   - When building out or updating a candidate backlog (`docs/project/backlog/proposed/`, matching `docs/project/user_stories/`, `PRIORITY.md`, `ROADMAP.md`, and PRD links), submit the entire candidate batch in one single atomic `docs/` commit and PR rather than creating separate commits per candidate item.
8. **Shared Platform, Upstream-First (platform-ci & platform-cdk)**:
   - CI gates, git hooks, reusable workflows and composite actions come from `srmccray/platform-ci`; CDK constructs come from `srmccray/platform-cdk` (ADR-0027, ADR-0028). Never re-add local copies of their scripts, hook bodies, workflow logic or constructs. Change the upstream repository first; its tagged release then arrives here as an automated `platform-pins/<provider>` PR (ADR-0029, below).
   - Keep every `srmccray/platform-ci` reference (`[tool.uv.sources]`, `uv.lock`, workflow `uses:`) on one SHA, and re-run `uv run platform-ci hooks install --repo .` after each bump (`hooks --check` reports drift).
   - Pin platform-cdk only to tagged releases (the bump workflow does this). Keep the npm spec as `git+https://github.com/srmccray/platform-cdk.git#<sha>` (never `github:`); the PR's `pr-aws-preflight` must show 0 replacements and 0 deletions for both stacks (`--fail-on-replacement`).
   - Service-owned values stay here: names, SSM prefix, domain, alarm email (`vars.ALERT_EMAIL`), `[tool.platform_ci.*]` config, and the service scripts `scripts/{dev,e2e_harness,export_openapi,bootstrap_ssm,register_oidc_client,export_v1_ratings,migrate_v1_to_v2}.py`.
   - Upstream playbooks: platform-ci `docs/how-to/agent-new-project-onboarding.md` and platform-cdk `docs/reference/constructs.md`.
   - **ADR IDs collide across repos.** platform-ci's ADR-0013/0014/0015 (stdlib core, supply-chain pinning, upstream-first) are not this repo's ADR-0013/0014/0015. Always write them repo-qualified ("platform-ci ADR-0014").
9. **Never Run `platform-ci bootstrap --force`**:
   - `--force` overwrites the customized workflow callers, `dependabot.yml` and `Dockerfile` with platform-ci's generic templates.
   - `--check` and `--dry-run` are always safe. Their only expected drift is the customized files above.
   - A plain `bootstrap` (no `--force`) writes only `AGENTS.md`. It keeps invariants 4–9 and refreshes the `platform-ci:begin/end` rules below, which are owned upstream: never edit them by hand. After it changes `AGENTS.md`, mirror the change to `docs/operating-manual.md` and `GEMINI.md`.
<!-- platform-ci:begin -->
- **Zero-Runtime-Bloat Stdlib CI (`platform-ci ADR-0013`)**: Keep `platform-ci` strictly in dev dependencies.
- **Immutable Supply-Chain Pinning (`platform-ci ADR-0014`)**: Pin Actions to 40-char SHAs and images to `@sha256:` digests.
- **Upstream-First Polyrepo Contracts (`platform-ci ADR-0015`)**: Consume `platform-ci` reusable workflows by 40-char SHA.
- **Automated First-Party Pin Bumps (`platform-ci ADR-0016`)**: Use conventional commits and `bump-pins.yml` with `first_party_owners`.
<!-- platform-ci:end -->
10. **Automated First-Party Pin Bumps (ADR-0029, platform-ci ADR-0016)**:
   - `platform-pins/<provider>` PRs from `srmccray-platform-pins[bot]` move `srmccray/*` SHA pins (with `# <tag>` comments) and lockfiles, and pass `specops-guard --verify-pr` without a `SpecOps-Task` trailer (`first_party_owners`). Non-major bumps auto-merge once every required check passes, including `pr-aws-preflight`; a major bump waits for review. Read the provider's release notes and the `cdk diff` before merging it.
   - Don't hand-edit first-party SHAs or add a task just to bump one. To pin a specific release, run the **Bump first-party pins** workflow (`workflow_dispatch`), or locally `uv run platform-ci bump-pins --repo srmccray/<name> --sha <sha> --tag <tag>` followed by `uv lock` and `npm --prefix <dir> install --package-lock-only --ignore-scripts`.
   - Third-party dependencies are unchanged: `open-pull-requests-limit: 0`, a `>= 7 day` cooldown, human-reviewed updates.
<!-- END CUSTOM INVARIANTS -->

---

## Design Principles

- **Version-Locked Specifications**: Requirements, user stories, and tasks live in the exact same git commit history as implementation code.
- **Thin Vertical Slicing**: Decompose PRDs into thin, single-pass vertical slices and architectural spikes rather than speculative horizontal layers.
- **Just-In-Time (JIT) Refinement**: Maintain a lean buffer of ~10 ready tasks in `refined/` to prevent specification rot before work begins.
- **Living Relational Graph**: Maintain bidirectional traceability from Personas -> PRDs -> Stories -> Tasks -> ADRs -> Commits.

---

## Agent Entry Points

`AGENTS.md` is the system constitution for every coding agent: Claude Code and other AGENTS.md-aware tools read it directly. Antigravity (`agy`, the default worker in `specops.toml` `[execution]`) reads `GEMINI.md` and `.agents/skills/**`, which must stay in sync with this file. `docs/operating-manual.md` is the published mirror of this file and matches it below the title.

---

## Project Structure & Navigation

All project management specifications live under `docs/project/`:

| Directory | Purpose |
|---|---|
| `docs/project/user_stories/PERSONAS.md` | Core user personas defining user needs and pain points |
| `docs/project/product/` | PRDs progressing from `idea/` to `shaped/`, `accepted/`, and `shipped/` |
| `docs/project/user_stories/` | Gherkin user stories defining end-to-end user journeys |
| `docs/project/adrs/` | Architectural Decision Records organized with `REGISTRY.md` |
| `docs/project/backlog/` | Work items in `complete/`, `refined/`, and `proposed/` |
| `docs/project/backlog/PRIORITY.md` | Strict sequential priority queue for engineering tasks |
| `docs/project/backlog/ROADMAP.md` | High-level delivery milestones |

---

## Documentation Directives (Diataxis Standards)

All system documentation outside `docs/project/` follows the **Diataxis framework** (`tutorials/`, `how-to/`, `reference/`, `explanation/`):

1. **Consult Existing Docs**: Search `docs/` before implementing changes or adding new conventions.
2. **Fix Stale Documentation**: Update inaccurate or outdated documentation discovered during your work.
3. **Document Reusable Capabilities**: When introducing or modifying public CLI flags, APIs, or architectural patterns, author corresponding how-to recipes or reference specs in `docs/`.

---

## Definition of Ready (DoR)

A backlog task or feature may only be transitioned to `refined/` and pulled into active development when:

1. **Task Metadata Complete**: Task frontmatter contains `id`, `title`, `status: Refined`, `target_bc`, and explicit dependencies.
2. **Governing Artifacts Linked**: Reference PRD in `docs/project/product/accepted/`, Persona in `docs/project/user_stories/PERSONAS.md`, and governing ADRs in `docs/project/adrs/accepted/` are cited.
3. **Executable BDD Specification**: Governing user story in `docs/project/user_stories/accepted/` provides executable Gherkin scenarios (`Given ... When ... Then`) whose test setup is achievable strictly through public frontdoors without backdoor tampering (ADR-0006).
4. **Generative Property Invariants Identified**: Core domain state spaces, combinatorial parsers, and health algorithms identify invariant properties for Hypothesis `@given(...)` testing (ADR-0009).
5. **Mutation Testing Scope Defined**: Target modules for Mutmut mutation testing identified with target >=80% mutant kill score (ADR-0009).
6. **INVEST Criteria Satisfied**: Validated as a thin vertical slice (Independent, Negotiable, Valuable, Estimable, Small [<500 lines per file], Testable) with zero speculative horizontal layers.
7. **Documentation Review**: Relevant existing documentation in `docs/` reviewed to prevent conflicting conventions.

---

## Definition of Done (DoD)

Work is complete and ready for integration into `main` only when:

1. **Blackbox Frontdoor Verification**: 100% test pass rate (`uv run pytest`) verifying observable contracts through public frontdoors with zero private mock backdoors (ADR-0003).
2. **Executable BDD Scenarios Passing**: All Gherkin acceptance criteria executed via `pytest-bdd` pass cleanly without mock backdoors (ADR-0006).
3. **Hypothesis Property Tests Passing**: Generative property tests verify domain invariants across randomized inputs without shrinking failures (ADR-0009).
4. **Mutmut Mutation Score Attained**: Target domain modules achieve >=80% mutant kill score under `mutmut` (ADR-0009).
5. **Codebase Health Check**: `uv run spec-ops health` reports 0 file limit violations (<500 lines) and 0 proactive warnings (<400 lines), and verifies `PRIORITY.md` sync (ADR-0002).
6. **Lockfile Integrity**: `uv lock --check` passes cleanly without unstaged dependency drifts.
7. **Documentation Integrity (Diataxis)**:
   - Inaccurate or stale docs discovered during work are corrected.
   - Reusable patterns, CLI commands, and architectural changes documented in `docs/how-to/` or `docs/reference/`.
   - Documentation builds cleanly with the same builder Pages publishes: `uv run platform-ci build-docs --docs-dir docs --out site --site-title "Movie Ranking v2" --openapi-file web/openapi.json`.
8. **Strict Backlog Progression**: Task is moved from `refined/` to `complete/` (or via `spec-ops queue complete <task-id>`) and `PRIORITY.md` updated atomically upon integration (ADR-0005).
9. **Commit Provenance**: Commits include structured trailers referencing governing tasks and stories (`SpecOps-Task: TASK-XXXX`).

---

## Task Execution Workflow

When picking up engineering work:

1. **Select Task**: Always select the highest-priority unassigned task in `docs/project/backlog/PRIORITY.md` located in `refined/`, and start it with `uv run spec-ops worktree start TASK-XXXX`.
2. **Review Invariants & DoR**: Verify task meets the Definition of Ready (DoR); read governing ADRs, PRDs, and user stories cited in the frontmatter.
3. **Implement**: Develop the solution using test-driven development through public frontdoors. Maintain BDD scenarios and Hypothesis property tests alongside feature code.
4. **Preflight Verification**: run the canonical list in `specops.toml` `[quality] preflight`. CI runs the same gates, and the managed `pre-commit`/`pre-push` hooks run the Python half:
   ```bash
   uv lock --check
   uv run platform-ci invariants --all
   uv run platform-ci supply-chain
   uv run platform-ci specops-guard --check-graph
   uv run spec-ops health
   uv run ruff check src tests scripts alembic
   uv run ruff format --check src tests scripts alembic
   uv run mypy src scripts
   uv run pytest
   npm --prefix web run lint
   npm --prefix web run typecheck
   npm --prefix web run test
   npm --prefix infra test
   ```
   When a task touches modules in `[tool.mutmut] only_mutate`, also run `uv run mutmut run` and check the score with `uv run platform-ci mutation-gate --min-score 80`.
5. **Complete**: Verify all Definition of Done (DoD) criteria. Integrate with `uv run spec-ops worktree finish --task-id TASK-XXXX` (moves the task to `complete/`) or a `feat/TASK-XXXX` PR followed by a `chore/` close PR, update `PRIORITY.md`, and link the commit or PR.
