---
id: ADR-0009
title: "Property-Based Verification and Mutation Testing Gate"
status: Accepted
domain: "Verification & Quality"
date: '2026-12-24'
---

# ADR-0009: Property-Based Verification and Mutation Testing Gate

## Status
Accepted. Restored on 2026-12-24 (TASK-0117). `AGENTS.md`, `GEMINI.md` and the DoR/DoD cited this ADR, and `.github/workflows/mutation.yml` and the property suites have enforced it since TASK-0009, but the record itself was never committed. It matches the identity-service ADR of the same number.

## Context
Analytics aggregators, Wrapped chapter selection, import parsing, PKCE and owner/time primitives are combinatorial pure-domain code where example-based tests miss edge cases.

## Decision
1. **Property-Based Testing (Hypothesis)**: Domain models, state machines, parsers and aggregation algorithms keep generative property tests (`@given(...)`), selected for mutation runs by `[tool.mutmut] pytest_add_cli_args_test_selection`.
2. **Mutation Testing (`mutmut >= 80%`)**: Pure domain modules in `[tool.mutmut] only_mutate` (kept in sync with the DDD purity list in `[tool.platform_ci.invariants]`) must reach an effective kill score of at least 80%, with `suspicious` mutants counted. It is enforced weekly by `mutation.yml` (platform-ci `reusable-mutation.yml`, `platform-ci mutation-gate --min-score 80`).

## Consequences
- Regressions in pure domain logic are caught, and test suites stay high-signal without mutating infrastructure wiring.
- Tasks touching `only_mutate` modules state their property invariants and mutation scope in their Definition of Ready.
