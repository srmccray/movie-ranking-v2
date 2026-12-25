---
id: '0120'
title: "Adopt the platform-ci AGENTS.md block and sync GEMINI.md and the operating manual"
status: Complete
prs: ["#182"]
created: 2026-12-24
persona: Robin
target_bc: core
dependencies:
  - TASK-0117
  - TASK-0119
governing_adrs:
  - ADR-0001
  - ADR-0027
governing_prds:
  - PRD-0007
governing_stories:
  - US-0120
---

# TASK-0120: Adopt the platform-ci AGENTS.md block and sync GEMINI.md and the operating manual

## Summary
At platform-ci `6c37191` (upstream TASK-0023), `bootstrap` keeps this repo's `<!-- BEGIN/END CUSTOM INVARIANTS -->` block. Inside that block it manages a `<!-- platform-ci:begin/end -->` sub-block with three upstream rules: platform-ci ADR-0013 (stdlib, dev-only), ADR-0014 (immutable SHA/digest pinning) and ADR-0015 (upstream-first contracts). `bootstrap --check` reports AGENTS.md as drifted only because that sub-block is missing (TASK-0119).

1. **Adopt the sub-block.** Insert it exactly as `bootstrap` generates it (via `merge_agents_custom_invariants`), so `bootstrap --check` no longer lists AGENTS.md.
2. **Correct invariant 9.** A plain `bootstrap` now merges AGENTS.md only; it overwrites other existing files only with `--force`. Restate the rule as: run `--check`/`--dry-run` freely, never `--force`, and mirror any AGENTS.md change to the other entry points.
3. **Sync.** `docs/operating-manual.md` mirrors AGENTS.md below the title. GEMINI.md gains the three upstream rules and the corrected bootstrap rule, as the user prefers (Antigravity/Gemini is the default worker). Check `.agents/skills/**` for stale bootstrap guidance; there is none at refinement time.

## Acceptance Criteria
```gherkin
Scenario: AGENTS.md carries the upstream platform-ci block with no bootstrap drift
  Given AGENTS.md at platform-ci 6c37191d2ca2713d7c76039082b2ca6077a15c7a
  When running uv run platform-ci bootstrap --dir . --ci-sha 6c37191d2ca2713d7c76039082b2ca6077a15c7a --service-name movie-ranking-v2 --stack-name MovieRankingV2Stack --check
  Then AGENTS.md is not listed as drifted
  And the CUSTOM INVARIANTS block still contains this repo's invariants 4-9

Scenario: Every agent entry point states the same upstream rules and bootstrap guidance
  Given AGENTS.md, docs/operating-manual.md and GEMINI.md
  When comparing their invariants
  Then docs/operating-manual.md matches AGENTS.md below the title
  And GEMINI.md states platform-ci ADR-0013, ADR-0014 and ADR-0015 and the same bootstrap guidance as AGENTS.md
```

## Generative Property Invariants & Mutation Testing Scope
- Invariant: `merge_agents_custom_invariants(AGENTS.md)` is idempotent on the adopted file (`bootstrap --check` shows no AGENTS.md drift).
- Mutation testing: n/a in this repository. The merge function is covered by platform-ci's `scaffold/bootstrap.py` mutation scope.

## Definition of Done
1. `bootstrap --check` drift no longer includes AGENTS.md; `diff <(tail -n +2 AGENTS.md) <(tail -n +2 docs/operating-manual.md)` is empty.
2. `uv run pytest`, `spec-ops health`, `platform-ci invariants --all`, `specops-guard --check-graph` and `platform-ci build-docs` pass.
