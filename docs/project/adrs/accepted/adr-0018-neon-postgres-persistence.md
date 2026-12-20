---
id: ADR-0018
title: "Neon Postgres in Production, Docker Postgres 16 Locally, UTC timestamptz"
status: Accepted
domain: "Persistence"
date: '2026-12-20'
---

# ADR-0018: Neon Postgres in Production, Docker Postgres 16 Locally, UTC timestamptz

## Status
Accepted

## Context
Minimizing cost for sporadic personal use while running realistic PostgreSQL blackbox tests locally and in CI.

## Decision
Production uses Neon Serverless Postgres (scale-to-zero after 5 minutes idle, pooled URL with `NullPool` at runtime, unpooled URL for Alembic migrations). Local dev and CI run PostgreSQL 16 in Docker. All timestamps are stored as `TIMESTAMPTZ` in UTC. Blackbox tests never substitute SQLite for Postgres.

## Consequences
- Zero-drift SQL semantics between dev/CI and prod and near-zero idle DB cost. First request after idle incurs ~1–2s Neon wake latency.
