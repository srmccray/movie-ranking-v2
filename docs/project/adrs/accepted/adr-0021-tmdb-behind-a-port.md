---
id: ADR-0021
title: "TMDB Behind a Port with Fixture-Backed Fake"
status: Accepted
domain: "Catalog"
date: '2026-12-20'
---

# ADR-0021: TMDB Behind a Port with Fixture-Backed Fake

## Status
Accepted

## Context
Direct TMDB HTTP calls make tests flaky and require an API key for basic local development.

## Decision
The `catalog` bounded context defines `MovieMetadataPort`. Production wires an `httpx` TMDB adapter using a key from SSM; tests and offline dev use a deterministic fixture-backed fake.

## Consequences
- Deterministic, offline-capable tests and local dev. Fixture snapshots need occasional refresh if TMDB payloads evolve.
