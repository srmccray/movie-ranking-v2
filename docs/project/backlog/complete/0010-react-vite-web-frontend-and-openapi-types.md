---
id: '0010'
title: "React + TypeScript + Vite web frontend & OpenAPI codegen"
status: Complete
prs:
  - "#8"
created: 2026-12-20
persona: Quinn
target_bc: web
dependencies:
  - TASK-0007
  - TASK-0008
  - TASK-0006
governing_adrs:
  - ADR-0016
  - ADR-0017
  - ADR-0020
governing_prds:
  - PRD-0001
  - PRD-0002
  - PRD-0003
  - PRD-0004
  - PRD-0009
governing_stories:
  - US-0001
  - US-0003
  - US-0004
  - US-0005
  - US-0006
  - US-0011
  - US-0012
---

# TASK-0010: React + TypeScript + Vite web frontend & OpenAPI codegen

## Summary
Build `web/` React 18 + strict TypeScript + Vite (`:5173` proxying `/api` to `:8100`), CSS custom-property design tokens, OpenAPI-generated TS API types + drift check, Cookie BFF auth + `X-CSRF-Token` fetch client, mobile-first <10s quick-add & rewatch history UI, analytics charts, Prime CSV import wizard, and cold-wake skeleton states.

## Mutation & Property Scope
Frontend TypeScript unit/component suite (`vitest`); OpenAPI schema drift check in CI.

## Definition of Done
1. `npm --prefix web run lint`, `typecheck`, `test`, and `build` pass cleanly.
2. OpenAPI TS schema matches `scripts/export_openapi.py` with zero drift.
3. Vitest + Testing Library unit/component tests cover quick-add, rewatches, and CSRF client.
