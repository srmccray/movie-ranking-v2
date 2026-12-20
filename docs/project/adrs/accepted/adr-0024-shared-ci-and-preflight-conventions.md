---
id: ADR-0024
title: "Shared CI and Strict Preflight Conventions with identity-service"
status: Accepted
domain: "Quality"
date: '2026-12-20'
---

# ADR-0024: Shared CI and Strict Preflight Conventions with identity-service

## Status
Accepted

## Context
As a polyrepo sibling to `identity-service`, v2 should enforce the same quality, supply-chain, and agent-guardrail standards.

## Decision
`specops.toml` preflight and GitHub Actions CI run identical checks: `uv lock --check`, `spec-ops health`, `spec-ops health --architecture`, `ruff`, `mypy`, `pytest`, and `web`/`infra` checks. `identity-client` is pinned in `pyproject.toml` / `uv.lock` via a Git tag/commit subdirectory URL (`git+https://github.com/srmccray/identity-service.git@<tag>#subdirectory=packages/identity-client`), never a committed relative `../` path.

## Consequences
- Consistent quality bar and reproducible Docker/Lambda/CI builds.
