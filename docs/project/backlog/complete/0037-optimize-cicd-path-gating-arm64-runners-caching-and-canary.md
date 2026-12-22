---
id: '0037'
title: "Optimize CI/CD path gating, native ARM64 builds, parallel caching & canary cost"
status: Complete
prs:
  - "#45"
created: 2026-12-21
persona: Robin
target_bc: core
dependencies:
  - TASK-0016
  - TASK-0019
governing_adrs:
  - ADR-0004
  - ADR-0011
  - ADR-0018
  - ADR-0019
  - ADR-0024
governing_prds:
  - PRD-0007
governing_stories:
  - US-0040
---

# TASK-0037: Optimize CI/CD path gating, native ARM64 builds, parallel caching & canary cost

## Summary
Eliminate redundant CI/CD runs on `docs/`-only PRs and speed up code PRs while preserving every supply-chain invariant (`ADR-0011`, SHA-pinned actions, immutable digests) and `main` branch protection (`SpecOps Invariant & Health Check`):
1. **Trigger-Level `paths:` Gating & No Duplicate PR Build in `deploy.yml`**: Trigger `deploy.yml` on `push: [main]` only when deployable paths change (`src/**`, `web/**`, `infra/**`, `alembic/**`, `alembic.ini`, `Dockerfile`, `.dockerignore`, `lambda_handler.py`, `pyproject.toml`, `uv.lock`, `.github/workflows/deploy.yml`), and on `pull_request` only when `infra/**` or `deploy.yml` changes (running `aws-preflight` `cdk diff` / IAM simulation without duplicating `ci.yml`'s `test-and-verify`).
2. **Branch-Protection-Safe `docs/` Fast Path in `ci.yml` (~7m30s -> ~30s)**: Keep the required `SpecOps Invariant & Health Check` job always running on `docs/**` and `*.md` changes (`uv lock --check`, `ci_invariants.py --all`, `specops_guard.py`) while skipping heavy Postgres, Playwright, CDK, and Docker jobs via `dorny/paths-filter`.
3. **Native `ubuntu-24.04-arm` Container Builds**: Replace x86 QEMU emulation (`docker/setup-qemu-action`) with free public-repo `ubuntu-24.04-arm` runners in `ci.yml` and `deploy.yml` (`~4m -> ~30s` ARM64 image builds + Trivy scans).
4. **Parallel `ci.yml` Job Fan-In**: Split serial steps into parallel `backend-postgres`, `frontend-e2e`, `infra-cdk`, and `container-arm64` jobs feeding the required `SpecOps Invariant & Health Check` gate (`~7m30s -> ~2m`).
5. **`concurrency` Cancellation & `npm`/Playwright Caching**: Cancel superseded PR runs automatically, enable `npm` cache on `actions/setup-node`, and cache `~/.cache/ms-playwright` keyed on `web/package-lock.json`.
6. **Neon Scale-to-Zero Canary Tuning (`canary.yml`)**: Stop waking Neon Postgres 24x/day (`17 * * * *` hitting `?check_db=true`); probe `/healthz` (edge/API/Lambda without DB wakeup) on schedule and/or run `?check_db=true` at most daily to keep Neon scaled to zero (`ADR-0018`, `<$2/mo`).

## Mutation & Property Scope
`scripts/ci_invariants.py --all`, `scripts/specops_guard.py`, and live GitHub Actions verification on both a `docs/`-only PR and a code PR.

## Definition of Done
1. `docs/**` / `*.md`-only PRs and `main` merges skip `deploy.yml` completely (`0` runs) and pass `ci.yml`'s `SpecOps Invariant & Health Check` in under 1 minute.
2. Code PRs run parallel cached CI jobs with native `ubuntu-24.04-arm` container builds and zero duplicate PR verification in `deploy.yml`.
3. `scripts/ci_invariants.py --all` passes (all Actions 40-char SHA-pinned, all Docker images `@sha256` pinned) and `canary.yml` preserves Neon scale-to-zero behavior.
