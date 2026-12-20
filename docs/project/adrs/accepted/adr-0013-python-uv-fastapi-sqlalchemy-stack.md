---
id: ADR-0013
title: "Python 3.13, uv, FastAPI, Async SQLAlchemy 2 and Alembic Backend Stack"
status: Accepted
domain: "Backend"
date: '2026-12-20'
---

# ADR-0013: Python 3.13, uv, FastAPI, Async SQLAlchemy 2 and Alembic Backend Stack

## Status
Accepted

## Context
v2 is a ground-up rewrite. identity-service already uses this stack; matching it lets both repos share tooling, CI, and preflight conventions and lets v2 consume `identity-client` natively.

## Decision
The backend uses Python 3.13+ managed by `uv` (with committed `uv.lock` and `uv lock --check` in preflight), FastAPI, async SQLAlchemy 2.0 (`NullPool` on Lambda), Alembic, Pydantic v2, `ruff`, and strict `mypy`.

## Consequences
- Shared conventions across repos, native `identity-client` support, and strong type/lint guarantees. Requires Python 3.13+ locally.
