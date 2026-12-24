---
id: '0115'
title: "Retire local re-tests of platform-ci internals and keep repo-compliance tests"
status: Proposed
created: 2026-12-24
persona: Robin
target_bc: core
dependencies:
  - TASK-0109
  - TASK-0110
governing_adrs:
  - ADR-0003
  - ADR-0027
governing_prds:
  - PRD-0007
governing_stories:
  - US-0115
---

# TASK-0115: Retire local re-tests of platform-ci internals and keep repo-compliance tests

## Summary
TASK-0109 rewrote the old script tests to import `platform_ci.*` instead of deleting them. As a result, this repo now unit-tests and property-tests another repository's private module layout. These tests duplicate platform-ci's own suite, are not a frontdoor (ADR-0003), and break whenever upstream moves a function, which makes every SHA bump (TASK-0116) harder than it should be.

| File | Upstream internals it re-tests | Keep |
|---|---|---|
| `tests/test_guardrail_scripts.py` | `is_sha_pinned_action`, `is_digest_pinned_image`, `is_exact_npm_version`, `find_git_sha_package_drift`, `build_protection_payload`, `render_markdown_to_html`, `build_static_site`, `run_smoke_checks`, `verify_lambda_handler` | Repo-compliance asserts only, through the CLI |
| `tests/test_mutation_gate.py` | `parse_mutmut_results_text`, `compute_mutation_score`, `evaluate_mutation_gate` (incl. Hypothesis properties) | Nothing: CI runs `mutation-gate` through `reusable-mutation.yml` |
| `tests/test_deploy_scripts.py` | `test_simulate_deploy_iam_detects_replacements_and_denied_actions` (`platform_ci.aws_preflight`) | `bootstrap_ssm` and `register_oidc_client` tests, which test our own scripts |
| `tests/test_ci_css_invariants.py` | `test_check_css_custom_properties_detects_missing_tokens` (detector property test) | Repo stylesheet tests (zero undefined vars, `<300` lines, Milestone 16 motion CSS) |
| `tests/test_specops_guard.py` + `features/specops_guardrails.feature` | `evaluate_active_task_gate` scenarios | `test_repo_specops_graph_has_zero_violations`, via `platform-ci specops-guard --check-graph` |
| `tests/test_cicd_workflows.py` + `features/cicd_pipeline.feature` | `run_smoke_checks`, `run_supply_chain_checks` helpers | Assertions about *this repo's* workflow callers (pinned SHA, required check name, ARM64 runner) |

What stays should call the public `platform-ci` CLI (`platform_ci.cli.main.main([...])` exit code and JSON output, or `uv run platform-ci ... --json`) against this repository, not individual helper functions.

## Generative Property Invariants & Mutation Testing Scope
- No `src/` domain module changes. The Hypothesis properties that are removed covered upstream code, and platform-ci keeps them in its own suite.
- `[tool.mutmut] pytest_add_cli_args_test_selection` lists none of the touched files, so mutation scope is unchanged.

## Acceptance Criteria (draft, refine before scheduling)
```gherkin
Scenario: Repo tests exercise platform-ci only through its CLI frontdoor
  Given the tests directory
  When searching for imports from platform_ci other than platform_ci.cli.main
  Then none are found
  And the remaining guardrail tests assert that this repository passes invariants, supply-chain and specops-guard --check-graph via CLI exit codes

Scenario: Service-owned script tests are preserved
  Given scripts/bootstrap_ssm.py and scripts/register_oidc_client.py
  When running uv run pytest tests/test_deploy_scripts.py
  Then their redaction, SecureString and redirect-URI tests still pass
```

## Definition of Done (Blackbox Frontdoor TDD)
1. `grep -rn "from platform_ci\." tests | grep -v "platform_ci.cli"` is empty.
2. `uv run pytest`, `uv run ruff check src tests scripts alembic`, `uv run mypy src scripts` and `uv run spec-ops health` pass.
3. The PR description lists each deleted test and the upstream platform-ci test that covers the same behavior.
