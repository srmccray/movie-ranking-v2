---
id: '0017'
title: Upstream Platform Alignment, Frontend Deduplication, and Bounded-Context Modularization
status: Accepted
created: 2026-12-28
target_persona: Robin
component: core
---

# PRD-0017 — Upstream Platform Alignment, Frontend Deduplication, and Bounded-Context Modularization

## Who this is for

- **Robin**: Platform maintainer keeping `movie-ranking-v2` aligned with upstream `identity-client`, `platform-ci`, and `platform-cdk` contracts while preventing codebase drift across frontend hooks and backend bounded contexts.
- **Quinn**: End user benefiting from tighter edge security headers, up-to-date unhashed PWA assets, and automatic cross-tab state synchronization when mutating watches from `Analytics` or `Watchlist`.

## What the person cannot do today

1. `movie-ranking-v2` still carries pre-extraction local Cookie BFF and PKCE implementations (`auth_bff.py`, `pkce.py`), lacks CloudFront `ResponseHeadersPolicy` security headers and CSP (`platform-cdk v0.4.0`), lacks `static-revalidate-paths` (`platform-ci v0.6.0`), and has `AGENTS.md` rule drift.
2. Mutating a watch from `Analytics` (`MovieDetailDrawer`) does not mark `Movies` stale, and `Movies` vs `Watchlist` duplicate paginated feed, infinite scroll, range selection, auto-save date, and poster-wall code while `web/src/api/client.ts` approaches `400` lines.
3. `src/library/` houses 4 sub-domains in 27 flat files, duplicates catalog hydration logic across routers, commits no-op transactions on steady-state `GET /rankings*` reads, and mounts `v1-migration` unconditionally in production.

## What good looks like

1. **Upstream Platform Alignment & Edge Hardening**: Adopt `identity_client.build_bff_router` (`0.4.0`), sync `platform-ci` (`v0.6.0`) rules + `static-revalidate-paths`, and enable `platform-cdk` (`v0.4.0`) `securityHeaders` + CSP in an isolated infra PR.
2. **Reactive Cross-Tab Sync & Frontend Deduplication**: Split `web/src/api/client.ts`, emit `onLibraryMutated` events to keep `Movies`/`Watchlist` synchronized across tabs, and extract shared hooks and layout utilities.
3. **Bounded-Context Modularization & Read Hygiene**: Modularize `src/library/` into `watches/`, `watchlist/`, `rankings/`, and `vault/` sub-packages, centralize `ensure_rich_catalog_movie` in `src/catalog/`, eliminate steady-state `GET /rankings*` commits, and gate `v1-migration` off in production.

## What this does not do

- Does not change user-facing domain features, database schemas, or external API routes beyond upstream `BFFUserResponse` (`/me`) and `/resume`.

## Checkable Outcomes

1. `GET /api/v1/auth/login`, `/callback`, `/resume`, `/refresh`, `/logout`, and `/me` execute via upstream `identity_client.build_bff_router` with zero local BFF/PKCE duplicate modules, `deploy.yml` revalidates unhashed public static files, and `MovieRankingStack` attaches CloudFront `ResponseHeadersPolicy` security headers across all behaviors with 0 resource replacements.
2. `web/src/api/client.ts` delegates domain methods to modular client files (`<200` lines each) and emits `onLibraryMutated` events so watch/watchlist/vocabulary mutations performed from `Analytics` or `Watchlist` automatically refresh `Movies` and `Watchlist` upon tab switch.
3. `Movies` and `Watchlist` share `usePaginatedFeed`, `useInfiniteScrollSentinel`, `useRangeSelection`, `useAutoSaveDate`, and a unified poster-wall primitive with all Vitest and Playwright E2E + WCAG AA checks passing.
4. `src/library/` is modularized into `watches/`, `watchlist/`, `rankings/`, and `vault/` sub-packages, `src/catalog/` centralizes `ensure_rich_catalog_movie`, steady-state `GET /api/v1/library/rankings*` requests perform zero no-op database commits, and `POST /api/v1/imports/v1-migration` defaults to disabled in production.

## Linked User Stories

- [`US-0162`: Adopt upstream identity-client Cookie BFF and owner policy](../../user_stories/accepted/us-0162-adopt-upstream-identity-client-cookie-bff-and-owner-policy.md)
- [`US-0163`: Sync platform-ci constitution and revalidate unhashed static assets](../../user_stories/accepted/us-0163-sync-platform-ci-constitution-and-revalidate-unhashed-static-assets.md)
- [`US-0164`: Attach CloudFront security response headers and CSP](../../user_stories/accepted/us-0164-attach-cloudfront-security-response-headers-and-csp.md)
- [`US-0165`: Modularize frontend API client and reactive cross-tab cache sync](../../user_stories/accepted/us-0165-modularize-frontend-api-client-and-reactive-cross-tab-cache-sync.md)
- [`US-0166`: Unify paginated feed and infinite-scroll hooks across Movies and Watchlist](../../user_stories/accepted/us-0166-unify-paginated-feed-and-infinite-scroll-hooks-across-movies-and-watchlist.md)
- [`US-0167`: Unify compact range selection, auto-save date, poster wall, and layout utilities](../../user_stories/accepted/us-0167-unify-compact-range-selection-autosave-date-poster-wall-and-layout-utilities.md)
- [`US-0168`: Centralize catalog hydration, read-only ranking GETs, and production migration gate](../../user_stories/accepted/us-0168-centralize-catalog-hydration-readonly-ranking-gets-and-prod-migration-gate.md)
- [`US-0169`: Modularize library sub-packages and codify CQRS read boundary](../../user_stories/accepted/us-0169-modularize-library-subpackages-and-codify-cqrs-read-boundary.md)

## Implementing Backlog Tasks

- [`TASK-0162`: Replace local Cookie BFF and PKCE with upstream identity_client.build_bff_router](../../backlog/proposed/0162-adopt-upstream-identity-client-bff-router-and-remove-local-pkce.md)
- [`TASK-0163`: Sync platform-ci AGENTS rules and static-revalidate-paths](../../backlog/proposed/0163-sync-platform-ci-agents-rules-and-static-revalidate-paths.md)
- [`TASK-0164`: Enable platform-cdk CloudFront securityHeaders and CSP](../../backlog/proposed/0164-enable-platform-cdk-cloudfront-security-headers-and-csp.md)
- [`TASK-0165`: Split frontend API client and centralize cross-tab mutation sync](../../backlog/proposed/0165-split-frontend-api-client-and-centralize-cross-tab-mutation-sync.md)
- [`TASK-0166`: Extract shared usePaginatedFeed and useInfiniteScrollSentinel hooks](../../backlog/proposed/0166-extract-shared-paginated-feed-and-infinite-scroll-hooks.md)
- [`TASK-0167`: Unify compact range selection, auto-save date, poster wall, and CSS utilities](../../backlog/proposed/0167-unify-compact-range-selection-autosave-date-poster-wall-and-css-utilities.md)
- [`TASK-0168`: Centralize catalog hydration, read-only ranking GETs, and v1-migration gate](../../backlog/proposed/0168-centralize-catalog-movie-hydration-readonly-ranking-gets-and-v1-migration-gate.md)
- [`TASK-0169`: Modularize src/library sub-packages and update architecture docs](../../backlog/proposed/0169-modularize-library-bounded-context-subpackages-and-update-architecture-docs.md)
