---
id: ADR-0014
title: "Bounded Contexts, Hexagonal Layout and Identity as an External Context"
status: Accepted
domain: "Architecture"
date: '2026-12-20'
---

# ADR-0014: Bounded Contexts, Hexagonal Layout and Identity as an External Context

## Status
Accepted

## Context
The `ddd` profile (ADR-0007) requires explicit bounded contexts. Users, credentials, and sessions belong to `identity-service`, not to Movie Ranking v2.

## Decision
Contexts are `catalog`, `library`, `analytics`, `imports`, `core`, and `composition`. Each separates pure domain models, ports, and adapters:
- **`library` Sub-Packages (TASK-0169)**: `src/library/` is organized into `watches/`, `watchlist/`, `rankings/`, and `vault/` sub-packages mounted through a thin `src/library/router.py` entry point.
- **CQRS Read-Projection Adapter**: `src/analytics/loader.py` is the sole cross-context read-projection adapter permitted to join `catalog` (`MovieModel`) and `library` (`LibraryEntryModel`, `WatchEventModel`, `WatchlistEntryModel`) ORM models for analytics/Wrapped read models without coupling write-side domain logic.
- **Identity Anti-Corruption Layer**: Identity is an external context consumed only through an anti-corruption layer wrapping `identity-client`; domain code receives an `OwnerId` value object (derived from JWT `sub`), never raw tokens or `Principal`.

## Consequences
- Domain logic stays pure, testable, and decoupled from auth transport. Introduces light ACL mapping boilerplate.
