---
id: '0117'
title: "Sync AGENTS.md, GEMINI.md, and .agents skills with platform-ci and platform-cdk"
status: Complete
prs: ["#175"]
created: 2026-12-24
persona: Robin
target_bc: core
dependencies:
  - TASK-0116
governing_adrs:
  - ADR-0001
  - ADR-0005
  - ADR-0027
  - ADR-0028
governing_prds:
  - PRD-0007
governing_stories:
  - US-0117
---

# TASK-0117: Sync AGENTS.md, GEMINI.md, and .agents skills with platform-ci and platform-cdk

## Summary
The agent rule files don't yet describe how this repo actually works since Milestones 17–18. Antigravity (`agy`, `specops.toml` `[execution] agent_command`, `target_agents = ["antigravity"]`) is the default worker, so `GEMINI.md` and `.agents/skills/**` must change together with `AGENTS.md`. `docs/operating-manual.md` is the published mirror of `AGENTS.md` and must match it byte-for-byte below the title.

Findings to fix:
1. **Preflight lists are narrower than the real gate.** `AGENTS.md` (Task Execution Workflow step 4), `GEMINI.md` (Preflight Verification), `.agents/skills/worker/SKILL.md`, `.agents/skills/spec-ops/SKILL.md` and `references/{orchestration_protocol,cli_primer,balancing_loop}.md` list only `spec-ops health`, `pytest` and `uv lock --check` (plus `mutmut` in AGENTS.md). `specops.toml` `[quality] preflight` and CI also run `platform-ci invariants --all`, `supply-chain`, `specops-guard --check-graph`, ruff, mypy, and the `web`/`infra` npm checks. Make `specops.toml` the single source of truth and have every rule file list the same commands, or point to it.
2. **Nonexistent command.** `.agents/skills/spec-ops/SKILL.md:84` and `references/cli_primer.md:91` use `spec-ops worktree create`. The subcommands are `start` and `finish`. Document `worktree finish` as the integration path, which TASK-0116 makes hook-compatible.
3. **Wrong enforcement citations.** AGENTS.md invariant 1 cites only `spec-ops health`, but `platform-ci invariants --all` (configured in `[tool.platform_ci.invariants]`) enforces the limit in hooks and CI. DoD 7 says `uv run spec-ops docs build`, but Pages is built by `platform-ci build-docs` in `reusable-deploy-pages.yml`. Pick the authoritative command and cite it.
4. **Stale mirror.** `docs/operating-manual.md` invariant 10 still says "blocked by `scripts/hooks/commit-msg` and CI (`scripts/specops_guard.py`)". AGENTS.md was updated, the mirror was not.
5. **New custom invariant: shared platform, upstream-first.** Add it inside the `<!-- BEGIN/END CUSTOM INVARIANTS -->` block of AGENTS.md (and the GEMINI.md list):
   - Never re-add local copies of CI scripts, hook scripts, reusable-workflow logic or CDK constructs. Change `srmccray/platform-ci` or `srmccray/platform-cdk` first, then bump the 40-char SHA here in a dedicated PR.
   - Pin platform-cdk only to SHAs recorded in its `docs/reference/releases.md`, write the npm spec by hand (`git+https://...#<sha>`, never `github:`), and attach a `cdk diff` with 0 replacements/deletions for both stacks.
   - Service-owned values (names, SSM prefix, domain, alarms email, `[tool.platform_ci.*]` config) and service scripts (`scripts/{dev,e2e_harness,export_openapi,bootstrap_ssm,register_oidc_client,export_v1_ratings,migrate_v1_to_v2}.py`) stay here.
   - Point agents at the upstream playbooks (`platform-ci/docs/how-to/agent-new-project-onboarding.md`, `platform-cdk/docs/reference/constructs.md`).
   - **ADR ID collision:** platform-ci's ADR-0013/0014/0015 (stdlib core, supply-chain pinning, upstream-first) are *not* this repo's ADR-0013/0014/0015 (Python stack, bounded contexts, identity auth). Write them as "platform-ci ADR-0014" etc., never as bare IDs.
6. **`platform-ci bootstrap` hazard.** `bootstrap` (without `--check`) replaces everything between the `CUSTOM INVARIANTS` markers with platform-ci's generic three-line block, which would delete this repo's invariants 4–7. Add a rule never to run `bootstrap` without `--check`/`--dry-run` here, and propose an upstream platform-ci task to merge into the block instead of replacing it.
7. **Dangling ADR citation.** AGENTS.md, GEMINI.md and the DoR/DoD cite ADR-0009 (Hypothesis and mutmut), but `docs/project/adrs/` has no ADR-0008 or ADR-0009, so `specops-guard --check-graph` rejects any task that cites it. Either restore ADR-0009 (the SpecOps `core`/`bdd` profile baseline) or re-point the citations to an existing ADR.
8. **Claude Code parity (negotiable).** `platform-ci`, `platform-cdk` and `identity-service` each ship a `CLAUDE.md`; this repo doesn't. Either add a thin `CLAUDE.md` that defers to `AGENTS.md`, or record that AGENTS.md is the only cross-agent entry point.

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

## Generative Property Invariants & Mutation Testing Scope
- Invariant: `docs/operating-manual.md` equals `AGENTS.md` below the title line.
- Invariant: every `uv run spec-ops ...` / `uv run platform-ci ...` subcommand named in an agent rule file exists in the pinned CLIs.
- Mutation testing: n/a. Agent rule and documentation files only, no `src/` change.

## Definition of Done (Blackbox Frontdoor TDD)
1. `diff <(tail -n +2 AGENTS.md) <(tail -n +2 docs/operating-manual.md)` is empty.
2. `uv run platform-ci invariants --all`, `specops-guard --check-graph`, `uv run spec-ops health` and `uv run spec-ops docs check` pass.
3. `uv run platform-ci bootstrap --check ...` output is recorded on the task, and AGENTS.md is the only drift it may report for agent files.
4. An upstream platform-ci task is proposed for the bootstrap custom-block merge (item 6), and its link is recorded on this task.
