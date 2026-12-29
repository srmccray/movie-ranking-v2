---
id: '0170'
title: "Enforce Vite/Playwright CSP parity and add CI E2E headroom"
status: Complete
created: 2026-12-28
completed: 2026-12-28
persona: Robin
target_bc: web
dependencies:
  - TASK-0164
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0011
governing_prds:
  - PRD-0018
governing_stories:
  - US-0170
prs:
  - '#295'
---

# TASK-0170: Enforce Vite/Playwright CSP parity and add CI E2E headroom

## Summary
Close the gap between local Vite dev/preview servers and production CloudFront CSP (`infra/csp.json`):

1. **Vite CSP Parity (`web/csp.ts`, `web/vite.config.ts`)**:
   - Add `web/csp.ts` importing `../infra/csp.json` to build `cspHeader({ devNonce })` using exact production directives on `preview` and dev-only Vite HMR exceptions (`'nonce-...'` + `'ws:'`/`'wss:'`) on `server`.
2. **Playwright CSP Guard & CI Headroom (`web/e2e/test.ts`, `web/e2e/csp.spec.ts`, `web/playwright.config.ts`)**:
   - Add `web/e2e/test.ts` extending Playwright `test` with a `cspGuard` fixture failing on `securitypolicyviolation` or CSP `console.error` messages, and update all 5 existing `web/e2e/*.spec.ts` files to import from `./test`.
   - Add `web/e2e/csp.spec.ts` verifying the `Content-Security-Policy` header and clean violation-free boot.
   - Set `timeout: process.env.CI ? 60_000 : 45_000` and `retries: process.env.CI ? 1 : 0` in `web/playwright.config.ts`.

## Verification Scope
- Canonical preflight (`ruff`, `mypy`, `pytest`, `web lint/typecheck/test`, `infra test`), Playwright E2E (`6/6`), and `build-docs`.

## Definition of Done
1. Local `vite` dev/preview servers emit `Content-Security-Policy` derived from `infra/csp.json`.
2. All 6 Playwright E2E specs pass with `cspGuard` active and CI timeout/retry headroom configured.
