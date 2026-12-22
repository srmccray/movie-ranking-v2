---
id: '0036'
title: "Refresh README and Diataxis documentation to match shipped architecture and APIs"
status: Accepted
created: 2026-12-21
persona: "Dev"
target_bc: "core"
feature: "FEAT-CORE-36"
governing_prd: "PRD-0006"
scenarios:
  - "Root README accurately documents production architecture, shipped features, local quickstart, and SpecOps guardrails"
  - "Diataxis reference, how-to, tutorial, and explanation docs match every live endpoint, CLI flag, and deployment workflow"
---

# US-0036 — Refresh README and Diataxis documentation to match shipped architecture and APIs

## Governing PRD
- [`PRD-0006: Local Developer Experience`](../../product/accepted/prd-0006-local-developer-experience.md)

## User Story

**As a** Dev,
**I want** `README.md` and the full Diataxis `docs/` suite (`tutorials/`, `how-to/`, `reference/`, `explanation/`) refreshed to reflect all shipped Milestone 6–8 features, endpoints, and workflows,
**So that** any contributor or future session reading the docs gets accurate, zero-staleness onboarding and API/CLI references.

## Acceptance Criteria

```gherkin
Scenario: Root README accurately documents production architecture, shipped features, local quickstart, and SpecOps guardrails
  Given a developer opens README.md on the default branch
  When inspecting the overview, bounded contexts, local quickstart, and production deployment links
  Then README.md reflects the live https://movies.stephenmccray.com production URL, per-watch enrichment, search/filters, cinema UI, Wrapped analytics, and SpecOps workflow accurately
```

```gherkin
Scenario: Diataxis reference, how-to, tutorial, and explanation docs match every live endpoint, CLI flag, and deployment workflow
  Given the FastAPI routes, CLI scripts, and AWS CDK deployment pipeline on main
  When comparing docs/reference/api-endpoints.md, docs/reference/cli.md, docs/how-to/*, and docs/tutorials/* against the codebase
  Then every endpoint (including /api/v1/library/watches, rewatch-pick, movies/{id}, and /api/v1/analytics/wrapped) and every script flag matches the live implementation cleanly
```
