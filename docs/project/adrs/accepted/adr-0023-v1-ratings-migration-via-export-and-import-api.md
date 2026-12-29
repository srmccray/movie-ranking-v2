---
id: ADR-0023
title: "v1 Ratings Migration: Versioned JSON Export Imported via the Public API"
status: Accepted
domain: "Migration"
date: '2026-12-20'
---

# ADR-0023: v1 Ratings Migration: Versioned JSON Export Imported via the Public API

## Status
Accepted

## Context
One user's existing movies and ratings in the v1 Neon database must move cleanly into v2 once without direct DB tampering.

## Decision
A throwaway read-only export script produces a versioned JSON bundle with movie/ranking counts and a SHA-256 checksum manifest. v2's `imports` context exposes an authenticated, idempotent import endpoint that creates `LibraryEntry` + initial `WatchEvent(watched_at=rated_at, rating=rating, source='v1_migration')` rows under the owner's `sub`, plus a verification report endpoint checking count and checksum parity.

## Consequences
- Auditable, idempotent, frontdoor-compliant migration preserving original `rated_at` timestamps.
- Post-cutover archival (`TASK-0168`, `TASK-0173`): `/api/v1/imports/v1-migration*` is gated off by default in `app_env="production"` (omitted from the production router and OpenAPI schema unless `ENABLE_V1_MIGRATION=true`), while `src/imports/` and `scripts/{export_v1_ratings,migrate_v1_to_v2}.py` remain preserved for repeatable verification.
