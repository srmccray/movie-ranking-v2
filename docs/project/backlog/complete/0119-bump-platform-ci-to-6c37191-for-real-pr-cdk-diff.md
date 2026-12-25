---
id: '0119'
title: "Bump platform-ci to 6c37191 so the PR cdk diff gate checks a real diff"
status: Complete
prs: ["#179"]
created: 2026-12-24
persona: Robin
target_bc: core
dependencies:
  - TASK-0116
  - TASK-0118
governing_adrs:
  - ADR-0005
  - ADR-0011
  - ADR-0027
governing_prds:
  - PRD-0007
governing_stories:
  - US-0119
---

# TASK-0119: Bump platform-ci to 6c37191 so the PR cdk diff gate checks a real diff

## Summary
Every platform-ci reference is pinned to `cdbc47b` (TASK-0116). Upstream `6c37191` adds three fixes:

- **TASK-0024 (`0b63bba`)**: the `pr-aws-preflight` job of `reusable-deploy-serverless.yml` runs `cdk diff` inside `infra-dir` and fails on a cdk error. `aws-preflight --check-diff-file` now rejects a diff with no `Stack <name>` section (`cdk-diff-missing`). At `cdbc47b` the PR replacement gate scanned an empty file: cdk ran from the repo root and failed with `--app is required`. This was found in TASK-0118 (#176).
- **TASK-0025 (`04cb577`)**: the managed `pre-commit` hook runs `specops-guard --check-graph --no-require-prs`, so `spec-ops worktree finish` integration commits pass. CI still requires `prs:`.
- **TASK-0023 (`6907524`)**: `bootstrap` merges the consumer's `<!-- BEGIN/END CUSTOM INVARIANTS -->` block and no longer scaffolds `scripts/hooks/*`.

Scope:
1. Update `[tool.uv.sources] platform-ci rev`, `uv.lock`, and all 10 `uses: srmccray/platform-ci/...@<sha>` references to `6c37191d2ca2713d7c76039082b2ca6077a15c7a`. The `uv.lock` change is approved by the repository owner for this task.
2. Reinstall managed hooks (`uv run platform-ci hooks install --repo .`) and confirm `hooks --check`.
3. Confirm the PR `deploy / pr-aws-preflight` log shows a real `Stack MovieRankingV2Stack` section. The pin bump touches `.github/workflows`, so the infra filter runs the job.
4. Record `bootstrap --check` drift at the new SHA. Do not run `bootstrap` without `--check` (AGENTS.md custom invariant 9).

## Acceptance Criteria
```gherkin
Scenario: All platform-ci references share the 6c37191 SHA
  Given pyproject.toml, uv.lock and every workflow under .github/workflows
  When running uv run platform-ci supply-chain and grepping for srmccray/platform-ci references
  Then exactly one 40-char platform-ci SHA appears and it is 6c37191d2ca2713d7c76039082b2ca6077a15c7a

Scenario: The PR replacement gate checks a real cdk diff
  Given a pull request that changes .github/workflows
  When deploy / pr-aws-preflight runs
  Then its log contains a "Stack MovieRankingV2Stack" section and aws-preflight reports no cdk-diff-missing or replacement findings
```

## Generative Property Invariants & Mutation Testing Scope
- Invariant: every `srmccray/platform-ci` reference carries the same 40-char SHA. `platform-ci supply-chain` checks the uv side, and the PR grep checks the workflows.
- Mutation testing: n/a in this repository. `check_cdk_diff_present` and hook rendering are covered by platform-ci's mutation scopes.

## Definition of Done
1. `uv run pytest`, `uv run spec-ops health`, `uv lock --check`, `platform-ci invariants --all`, `supply-chain` and `specops-guard --check-graph` pass.
2. CI, including `deploy / pr-aws-preflight`, passes on the PR, and the preflight log shows the real diff.
3. After merge, main Deploy and CI succeed and `platform-ci smoke-check --check-db` passes.

## Outcome
The reusable `paths-filter` matches only `infra/**`, so a workflow-only pin bump skips the PR diff steps. The second scenario was verified locally with the 6c37191 step against the live stack: a real `Stack MovieRankingV2Stack` section, no differences, `aws-preflight` OK, and the old failure output now gives `cdk-diff-missing` (#179 comment). platform-ci TASK-0026 proposes running the preflight on caller workflow changes.
