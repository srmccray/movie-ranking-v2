---
title: Architecture & Polyrepo Boundaries
diataxis_type: explanation
---

# Architecture & Polyrepo Boundaries

Movie Ranking v2 separates domain logic, persistence, HTTP transport, and shared platform infrastructure across explicit bounded contexts (ADR-0007, ADR-0014) and three upstream repositories.

## Bounded-Context DAG & Library Sub-Packages

The backend enforces an acyclic dependency graph (`core` -> `catalog` -> `library` -> `imports` / `analytics` -> `composition`) via `uv run platform-ci invariants --all`.

Inside `src/library/`, the 25 modules are organized into four cohesive sub-packages mounted through a thin aggregator at `src/library/router.py`:

- `src/library/watches/`: watch logging, edits, bulk edits, feed queries, detail drawer projections, and enrichment/vocabulary domain rules.
- `src/library/watchlist/`: unwatched recommendation queue, bulk mutations, and watch-conversion provenance.
- `src/library/rankings/`: standalone head-to-head ranking engine, duel selection, and scoped leaderboard queries (with read-only steady-state `GET /rankings*` endpoints).
- `src/library/vault/`: Personal Data Vault JSON/CSV export and transactional vocabulary rename/delete routes.

Inside `src/analytics/`, shared `domain.py`, `dimensions.py`, `loader.py`, and `router.py` coordinate three feature sub-packages:

- `src/analytics/dashboard/`: Bento dashboard sections, companion/scale/craft analytics, recommendations, and DTOs.
- `src/analytics/drilldown/`: time-scoped film drill-downs, KPI aggregations (`aggregation.py`), matchers, and recommendation drill-downs.
- `src/analytics/wrapped/`: Year-in-Review / All-Time Wrapped report builder, chapters, poster layouts, and DTOs.

## CQRS Read-Projection Boundary

`src/analytics/loader.py` is the sole cross-context read-projection adapter permitted to join `catalog` (`MovieModel`) and `library` (`LibraryEntryModel`, `WatchEventModel`, `WatchlistEntryModel`) ORM models. Write-side domain logic in `library` never imports `analytics`.

## Frontend Modularization & Reactive Sync

`web/src/api/client.ts` provides transport, CSRF handling, response caching, and the `onLibraryMutated` event bus while delegating domain calls to `libraryClient.ts`, `analyticsClient.ts`, `rankingClient.ts`, and `watchlistClient.ts`. `Movies` and `Watchlist` share `usePaginatedFeed`, `useInfiniteScrollSentinel`, `useRangeSelection`, `useAutoSaveDate`, `<PosterWallTile>`, and `.row-between` / `.push-end` / `.mt-2` layout utilities. UI components are organized under `web/src/components/{common,library,watchlist,analytics,rankings,wrapped}/`.

## Upstream Polyrepo Contracts

- **`srmccray/identity-client` (`v0.4.0`)**: Cookie BFF `/api/v1/auth/*` routes (`build_bff_router`), JWT verification, owner-email access policy, and `LocalIssuer` test fixtures.
- **`srmccray/platform-ci` (`v0.6.1`)**: Reusable CI/deploy/docs/mutation workflows, git hooks, SpecOps graph guards, and `static-revalidate-paths`.
- **`srmccray/platform-cdk` (`v0.4.0`)**: Shared AWS CDK constructs (`MovieRankingStack`) including `securityHeaders` and `infra/csp.json`.
