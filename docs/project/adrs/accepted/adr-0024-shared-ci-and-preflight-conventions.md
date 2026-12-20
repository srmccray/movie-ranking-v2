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
`specops.toml` preflight, local `scripts/hooks/{pre-commit,pre-push}`, and GitHub Actions CI run matching checks: `uv lock --check`, `ci_invariants.py --all` (file limits, DDD purity, acyclic BCs, registry completeness, 40-char SHA Actions, `@sha256:` Docker digests, `--require-hashes` wheels, exact npm pins + `.npmrc` `ignore-scripts=true`), SQLite `String(N)` flush length parity, `ruff`, `mypy`, `pytest`, PR-time ARM64 Lambda container build + `lambda_smoke.py` + Trivy `CRITICAL` CVE scan, `cdk synth --all`, `web` checks, and `main` branch protection. `identity-client` is pinned in `pyproject.toml` / `uv.lock` via a Git commit subdirectory URL (`git+https://github.com/srmccray/identity-service.git@<sha>#subdirectory=packages/identity-client`), never a committed relative `../` path.

## Consequences
- Consistent quality bar and reproducible Docker/Lambda/CI builds.
