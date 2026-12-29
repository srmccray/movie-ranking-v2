---
id: PRD-0018
title: "v2 Final Polish, CSP Parity, Sub-Package Organization, and Lifecycle Archival"
status: Accepted
created: 2026-12-28
target_persona: "Robin, Dev, Quinn"
component: web
governing_adrs:
  - ADR-0001
  - ADR-0002
  - ADR-0007
  - ADR-0014
  - ADR-0019
  - ADR-0023
  - ADR-0028
---

# PRD-0018: v2 Final Polish, CSP Parity, Sub-Package Organization, and Lifecycle Archival

## Who Is This For

- **Robin**: Release & platform owner seeking live least-privilege OIDC role parity (`TASK-0113`), local/edge CSP enforcement parity (`TASK-0170`), dormant `v1-migration` archival (`TASK-0173`), and clean `shipped/` PRD archival.
- **Dev**: Contributor navigating cohesive `src/analytics/` and `web/src/components/` feature directories (`TASK-0171`, `TASK-0172`) with reliable Playwright CI runs.
- **Quinn**: End user protected by verified Content-Security-Policy enforcement in both production CloudFront and local Vite E2E suites.

## What the person cannot do today

1. CloudFront enforces `infra/csp.json`, but local Vite dev/preview servers do not send `Content-Security-Policy` headers and Playwright E2E lacks an automatic `securitypolicyviolation` guard (`TASK-0170`).
2. `src/analytics/` houses 24 flat modules (`drilldown.py` at 385 lines) and `web/src/components/` houses 67 flat components (`TASK-0171`, `TASK-0172`).
3. `POST /api/v1/imports/v1-migration` archival and production OpenAPI omission lack explicit documentation and schema assertions (`TASK-0173`), and CI mobile E2E lacks runner retry headroom.

## Checkable Outcomes

1. `web/vite.config.ts` serves `infra/csp.json` (`web/csp.ts`), Playwright enforces zero `securitypolicyviolation` events across all specs + `csp.spec.ts`, and CI retries flaky mobile runner timeouts cleanly.
2. `src/analytics/` is modularized into `dashboard/`, `drilldown/`, and `wrapped/` sub-packages (`drilldown/report.py < 260` lines) with `>=80%` `mutmut` kill score.
3. `web/src/components/` is organized into `common/`, `library/`, `watchlist/`, `analytics/`, `rankings/`, and `wrapped/` with 100% tests and E2E passing.
4. Dormant `v1-migration` archival and production OpenAPI omission are verified by frontdoor tests and docs.

## Linked User Stories

- [`US-0170`: Enforce local Vite and Playwright CSP parity with CI headroom](../../user_stories/accepted/us-0170-enforce-local-vite-and-playwright-csp-parity-with-ci-resilience.md)
- [`US-0171`: Modularize analytics bounded context into domain sub-packages](../../user_stories/accepted/us-0171-modularize-analytics-bounded-context-into-domain-subpackages.md)
- [`US-0172`: Organize frontend components into cohesive feature folders](../../user_stories/accepted/us-0172-organize-frontend-components-into-cohesive-feature-folders.md)
- [`US-0173`: Formalize dormant v1-migration archival and production OpenAPI omission](../../user_stories/accepted/us-0173-formalize-dormant-v1-migration-archival-and-production-openapi-omission.md)

## Implementing Backlog Tasks

- [`TASK-0170`: Enforce Vite/Playwright CSP parity and CI E2E headroom](../../backlog/complete/0170-enforce-vite-playwright-csp-parity-and-ci-e2e-headroom.md)
- [`TASK-0171`: Modularize src/analytics sub-packages and decompose drilldown](../../backlog/complete/0171-modularize-analytics-subpackages-and-decompose-drilldown.md)
- [`TASK-0172`: Organize web/src/components into feature directories](../../backlog/complete/0172-organize-web-components-into-feature-directories.md)
- [`TASK-0173`: Document dormant v1-migration archival and verify prod OpenAPI](../../backlog/complete/0173-document-dormant-v1-migration-archival-and-verify-prod-openapi.md)
