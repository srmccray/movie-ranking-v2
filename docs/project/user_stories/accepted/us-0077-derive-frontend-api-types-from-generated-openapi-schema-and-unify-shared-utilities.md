---
id: '0077'
title: "Derive frontend API types from generated OpenAPI schema and unify shared frontend constants and utilities"
status: Accepted
created: 2026-12-22
persona: "Dev"
target_bc: "web"
feature: "FEAT-WEB-77"
governing_prd: "PRD-0011"
scenarios:
  - "web/src/api/client.ts derives request, query, and enum types directly from schema.generated.ts"
  - "Shared nav tab, watch format, runtime, reduced-motion, abort, and page-size utilities have a single source of truth"
  - "Dead client types and superseded helpers are removed without breaking Vitest or TypeScript"
---

# US-0077 — Derive frontend API types from generated OpenAPI schema and unify shared frontend constants and utilities

## Governing PRD
- [`PRD-0011: Responsive Cinema UI & Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Dev,
**I want** `web/src/api/client.ts` to derive payload and query types from `schema.generated.ts` and all duplicated frontend constants and utilities centralized,
**So that** backend OpenAPI changes propagate automatically to TypeScript without hand-rolled type drift or `Parameters<typeof ...>` workarounds.

## Acceptance Criteria

```gherkin
Scenario: web/src/api/client.ts derives request, query, and enum types directly from schema.generated.ts
  Given schema.generated.ts defines all backend DTOs and operation parameters
  When inspecting web/src/api/client.ts and consumer components
  Then MeResponse, DrilldownKind, WatchSort, WatchFilters, AnalyticsScope, LogWatchPayload, and EditWatchPayload derive from schema.generated.ts with zero reverse imports from hooks into components

Scenario: Shared nav tab, watch format, runtime, reduced-motion, abort, and page-size utilities have a single source of truth
  Given components and hooks check reduced motion, format runtime, list watch formats, or paginate watches
  When importing shared frontend constants and utilities
  Then duplicate definitions of prefersReducedMotion, formatRuntime, NavTabKey, WATCH_FORMATS, isAbortError, and WATCH_FEED_PAGE_SIZE=12 are consolidated

Scenario: Dead client types and superseded helpers are removed without breaking Vitest or TypeScript
  Given unused WatchEventItem and clearMovieDetailCache exports in client.ts
  When running tsc --noEmit, eslint, and vitest run
  Then zero unused client exports remain and all checks pass
```
