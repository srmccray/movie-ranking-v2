---
id: '0114'
title: "Supersede ADR-0024 and fix stale local-script references in docs"
status: Complete
prs: ["#172"]
created: 2026-12-24
persona: Dev
target_bc: core
dependencies:
  - TASK-0110
  - TASK-0111
governing_adrs:
  - ADR-0001
  - ADR-0027
  - ADR-0028
governing_prds:
  - PRD-0006
governing_stories:
  - US-0114
---

# TASK-0114: Supersede ADR-0024 and fix stale local-script references in docs

## Summary
Milestones 17 and 18 deleted the local guardrail scripts, `scripts/hooks/*` and the duplicated `infra/lib` constructs, but some living docs still tell readers to run them. This is a `docs/`-only change and can ship without a lifecycle-gate task branch.

1. **ADR-0024 → Superseded by ADR-0027.** ADR-0024's Decision still prescribes `ci_invariants.py --all`, `lambda_smoke.py` and `scripts/hooks/{pre-commit,pre-push}`. Use `uv run spec-ops adr supersede` (or edit frontmatter, Status section and `adrs/REGISTRY.md` by hand) so it points to ADR-0027. The identity-client Git-SHA pin rule it holds is already restated in ADR-0027.
2. **`docs/contributing.md`**: replace `scripts/build_docs.py --out site` and `scripts/ci_invariants.py --all` with `uv run platform-ci build-docs --docs-dir docs --out site --site-title "Movie Ranking v2" --openapi-file web/openapi.json` and `uv run platform-ci invariants --all`.
3. **`docs/reference/cli.md`**: the `export_openapi.py --check` entry says drift is "enforced locally in `ci_invariants.py --all`". State where it is enforced now (CI `frontend-e2e`, and pre-push once TASK-0116 configures it).
4. **Leave history alone.** Completed tasks and the accepted stories for finished work (US-0020, US-0040, US-0048, US-0082, US-0085–US-0088) describe what was true when they shipped. Do not rewrite them.

`docs/operating-manual.md` is the published mirror of `AGENTS.md` and is fixed in TASK-0117 alongside it.

## Acceptance Criteria
```gherkin
Scenario: Living docs reference only commands that exist
  Given the retired scripts ci_invariants.py, supply_chain_invariants.py, build_docs.py, lambda_smoke.py, check_mutation_score.py and scripts/hooks/*
  When searching docs/ outside docs/project/backlog/complete/ and completed-work user stories
  Then no page tells the reader to run a retired script
  And ADR-0024 is Superseded by ADR-0027 in both its frontmatter and adrs/REGISTRY.md
```

## Generative Property Invariants & Mutation Testing Scope
- Invariant: every relative Markdown link and registry row resolves (`platform-ci invariants --all` link and registry checks); no living doc names a retired script.
- Mutation testing: n/a. Documentation only, no `src/` change.

## Definition of Done (Blackbox Frontdoor TDD)
1. `uv run platform-ci invariants --all` (link and registry checks) and `uv run platform-ci specops-guard --check-graph` pass.
2. `uv run platform-ci build-docs --docs-dir docs --out site --site-title "Movie Ranking v2" --openapi-file web/openapi.json` builds cleanly.
3. `uv run spec-ops health` reports 0 violations.
