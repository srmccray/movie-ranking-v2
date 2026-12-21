---
id: '0017'
title: "Accessible loading spinners, concurrent TMDB enrichment & live v1 migration"
status: Complete
prs:
  - "#23"
created: 2026-12-21
persona: Quinn
target_bc: web
dependencies:
  - TASK-0012
  - TASK-0013
governing_adrs:
  - ADR-0021
  - ADR-0023
governing_prds:
  - PRD-0005
  - PRD-0009
governing_stories:
  - US-0017
  - US-0022
---

# TASK-0017: Accessible loading spinners, concurrent TMDB enrichment & live v1 migration

## Summary
Added `LoadingSpinner.tsx` (`sm`/`md`/`lg`, reduced-motion safe) across session check, sign-in/sign-out, library load/refresh, analytics, autocomplete, inline watch logging, and watch-card actions; added `asyncio.Semaphore(8)` live TMDB enrichment in `src/imports/v1_migration_router.py` and `--v2-database-url`/`--owner-id`/`--summary-only` ASGI mode in `scripts/migrate_v1_to_v2.py`; and migrated all 54 v1 movies and 54 rankings with SHA-256 parity and idempotency verified.

## Definition of Done
1. Vitest, Vite production build, and Playwright E2E + Axe WCAG 2.1 AA pass with 0 violations.
2. Live v1 -> v2 migration of 54 movies / 54 rankings succeeds with 54/54 TMDB enrichments and matching SHA-256 checksum.
