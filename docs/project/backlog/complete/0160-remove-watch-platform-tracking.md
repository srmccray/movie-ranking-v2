---
id: '0160'
title: "Remove watch_platform tracking from watch input, filters, exports, analytics, and schema"
status: Complete
created: 2026-12-28
prs:
  - "#268"
persona: Quinn
target_bc: library
dependencies:
  - TASK-0159
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0007
  - ADR-0009
  - ADR-0025
  - ADR-0030
governing_prds:
  - PRD-0014
  - PRD-0015
governing_stories:
  - US-0160
---

# TASK-0160: Remove watch_platform tracking from watch input, filters, exports, analytics, and schema

## Summary
Streamline movie watch logging and downstream surfaces by removing `watch_platform` tracking end-to-end while keeping `Theater | Home | Airplane` viewing format, the 8 curated `What stood out` craft chips, and `Seen previously` (`has_exact_date`):

1. **Database & Library (`alembic/versions/0012_drop_watch_platform.py`, `src/library/`)**: Forward migration dropping `ck_watch_events_watch_platform` and `watch_events.watch_platform`; remove `watch_platform` / `watch_platforms` from ORM models, domain, repository, schemas, queries, vocabulary, and CSV/JSON exports.
2. **Analytics (`src/analytics/`)**: Remove `watch_platform`, `PlatformBreakdownPoint`/`DTO`, `compute_platform_breakdown`, and `"platform"` drilldowns; rename `dashboard_craft_platforms.py` to `dashboard_craft.py`.
3. **Frontend & Docs (`web/src/`, `docs/`)**: Remove platform chips/input from watch composer/editors, platform filters, `Missing platform` backfill chip, and `Platforms & Screenings` analytics card; regenerate OpenAPI/TS schema and update E2E/unit tests and Diataxis docs.

## Generative Property Invariants & Mutation Testing Scope
- Maintain `>=80%` `mutmut` kill score on `library.enrichment_domain`, `library.domain`, `analytics.dashboard_craft`, `analytics.dashboard`, and `analytics.drilldown_matchers`.

## Definition of Done
1. Forward migration `0012_drop_watch_platform`, regenerated OpenAPI schema, Python/Vitest/Playwright E2E tests, and full canonical preflight pass with zero platform tracking remaining.
