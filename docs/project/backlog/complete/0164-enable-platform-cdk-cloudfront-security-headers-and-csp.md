---
id: '0164'
title: "Enable platform-cdk CloudFront securityHeaders and CSP in isolated infra PR"
status: Complete
created: 2026-12-28
completed: 2026-12-28
persona: Robin
target_bc: infra
dependencies:
  - TASK-0163
governing_adrs:
  - ADR-0019
  - ADR-0028
governing_prds:
  - PRD-0017
governing_stories:
  - US-0164
prs:
  - '#279'
---

# TASK-0164: Enable platform-cdk CloudFront securityHeaders and CSP in isolated infra PR

## Summary
Adopt `platform-cdk v0.4.0` opt-in `securityHeaders` on `createEdgeRouting` in a standalone infra PR (Custom Invariant #4):

1. **CSP Policy (`infra/csp.json`, `infra/lib/movie-ranking-stack.ts`)**:
   - Define strict CSP in `infra/csp.json` (`'self'`, `https://image.tmdb.org`, `data:`, `blob:`, `object-src 'none'`, `frame-ancestors 'none'`).
   - Load via `sitePolicy()` in `MovieRankingStack` and pass `securityHeaders` to `createEdgeRouting(...)`.
2. **CDK Assertions & Docs (`infra/tests/stack.test.ts`, `docs/how-to/deploy-aws-cdk.md`)**:
   - Assert `AWS::CloudFront::ResponseHeadersPolicy` and its attachment across default and `/api/*` + `/healthz` behaviors.

## Verification Scope
- `npm --prefix infra test`, `npx --prefix infra cdk synth --quiet`, and CI `pr-aws-preflight` (0 replacements, 0 deletions).

## Generative Property Invariants & Mutation Testing Scope
- Pure CDK infrastructure slice; zero Python domain modules modified.

## Definition of Done
1. Isolated `infra/` PR passes `npm --prefix infra test`, `cdk synth`, and `pr-aws-preflight` with 0 replacements and 0 deletions.
2. `docs/how-to/deploy-aws-cdk.md` documents `infra/csp.json` and edge security headers.
