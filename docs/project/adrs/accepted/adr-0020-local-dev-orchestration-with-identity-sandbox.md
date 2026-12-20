---
id: ADR-0020
title: "Local Dev: One Command, Sibling identity-service Sandbox, Offline Mode"
status: Accepted
domain: "Developer Experience"
date: '2026-12-20'
---

# ADR-0020: Local Dev: One Command, Sibling identity-service Sandbox, Offline Mode

## Status
Accepted

## Context
Target is clone to running app with sign-in in under 2 minutes. `identity-service` provides `scripts/dev.py` on port `8000` and Postgres `54329`.

## Decision
`scripts/dev.py up` in v2 starts v2 Postgres, locates `../identity-service` (`IDENTITY_SERVICE_DIR` override) to start or reuse its sandbox on `:8000`, runs migrations/seed, and boots v2 API on `127.0.0.1:8100` and Vite web on `localhost:5173`. `scripts/dev.py doctor --json` verifies readiness. An `--offline` mode (and test suite default) uses `identity_client.testing.LocalIssuer` + fake TMDB with zero sibling/network dependency.

## Consequences
- Sub-2-minute local onboarding with non-conflicting ports (`5173` / `8100` / `8000`) and fast offline unit/API testing.
