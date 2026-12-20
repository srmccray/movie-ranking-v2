---
id: ADR-0017
title: "React, TypeScript and Vite Frontend with OpenAPI-Generated API Types"
status: Accepted
domain: "Frontend"
date: '2026-12-20'
---

# ADR-0017: React, TypeScript and Vite Frontend with OpenAPI-Generated API Types

## Status
Accepted

## Context
Quinn needs a fast mobile-first SPA with consistent tokens, and hand-written API types drift from FastAPI schemas.

## Decision
Use React + strict TypeScript + Vite (`localhost:5173`, proxying `/api` to `127.0.0.1:8100`), CSS custom-property design tokens, Vitest + Testing Library, and Playwright for BDD. Generate TypeScript API types from the FastAPI OpenAPI schema and check for drift in preflight.

## Consequences
- Type-safe frontend-backend contract and fast Vite dev loop. Adds a schema codegen check to preflight.
