<p align="center">
  <img src="docs/assets/movie-ranking-logo-master.jpg" alt="Movie Ranking logo" width="96" />
</p>

# Movie Ranking v2

Personal movie watch log, rewatch history, viewing analytics, and Spotify Wrapped–style Year in Review, live at **[movies.stephenmccray.com](https://movies.stephenmccray.com)** and governed end-to-end by **SpecOps** Project Management as Code (PMaC). Integrates with [`identity-service`](https://github.com/srmccray/identity-service) via a Stateless Cookie Backend-for-Frontend (BFF) and `identity-client`.

## Key Capabilities
- **Low-Friction Watch & Rewatch Logging**: Single-line debounced TMDB autocomplete search bar opening a focused Log-Watch Modal (`theater | home | airplane` format, optional notes, tags, `♥` favorite heart, and `One & Done` rewatch exclusion) while keeping default logging strictly 2 taps.
- **Per-Watch Feed & Rich Detail Drawer**: `IntersectionObserver` infinite scroll, `Detailed Feed` vs. `Poster Wall` view modes, in-place optimistic inline edits, DB-first Movie Detail Drawer (`0` live TMDB calls), and progressive-disclosure search/filter modal with active filter pills + random `Pick a Rewatch`.
- **Viewing Analytics & Year in Review (Wrapped)**: GitHub-style rolling-year `ActivityHeatmap`, 6-axis polar SVG genre spiderweb radar (`Watch Count` / `Average Rating`), rating distribution, and a `9:16` Year in Review story deck with taint-safe HTML5 `<canvas>` PNG summary card export.
- **Serverless Cost Discipline (`~$0–$1/mo`)**: ARM64 container Lambda, HTTP API, S3 + CloudFront OAC, SSM secrets, Neon scale-to-zero Postgres, and path-gated CI/CD (`ubuntu-24.04-arm` + scale-to-zero canary probes).

## Architecture & Bounded Contexts
- `src/core/`: Settings (+ AWS SSM overlay), async SQLAlchemy 2.0 (`NullPool` on Lambda), RFC 7807 Problem Details, pure `OwnerId` and `pkce` helpers.
- `src/composition/`: FastAPI composition root, Identity ACL, Stateless Cookie BFF (`/api/v1/auth/*`), signed `user.deleted` webhook receiver, `/healthz`.
- `src/catalog/`: `MovieMetadataPort`, deterministic `FakeMovieMetadataAdapter`, production `TmdbMovieMetadataAdapter`, `GET /api/v1/movies/search`.
- `src/library/`: Pure `LibraryEntryAggregate` + `WatchRecord` aggregate (`watched_at`, `rating 1..5`, `watch_format`, `notes`, `would_not_rewatch`, `is_favorite`, `tags`), `queries.py`, `detail_router.py`.
- `src/analytics/`: Rolling-year activity timeline, rewatch totals, genre breakdown, `1–5` rating distribution, and pure `wrapped.py` Year in Review aggregator.
- `src/imports/`: Idempotent v1 Neon JSON export/import with live TMDB metadata re-enrichment and SHA-256 parity verification.
- `web/`: React 18 + strict TypeScript + Vite SPA (`:5173` proxying `/api` to `:8100`), WCAG 2.1 AA tokens, OpenAPI-generated types, Vitest, and Playwright + Axe E2E.
- `infra/`: AWS CDK v2 TypeScript serverless stack (`MovieRankingV2Stack` + `MovieRankingOidcRoleStack`).

## Quickstart (Under 2 Minutes)
```bash
uv sync --locked
uv run python scripts/dev.py doctor --json
uv run python scripts/dev.py up --db sqlite --offline
```
In another terminal:
```bash
npm --prefix web ci --ignore-scripts
npm --prefix web run dev
```
Open `http://localhost:5173`.

## Verification & SpecOps Guardrails
Every non-`docs/` commit and PR must cite an active `status: Refined` task (`SpecOps-Task: TASK-XXXX`) in `docs/project/backlog/refined/`, keep all source files under `<500` lines (`<400` CI threshold), and pass local preflight:
```bash
uv run python scripts/ci_invariants.py --all
uv run python scripts/specops_guard.py
uv run ruff check src tests scripts alembic
uv run mypy src scripts
uv run pytest
npm --prefix web run test && npm --prefix web run test:e2e
```

## Documentation
- [Documentation Index](docs/index.md) · [Getting Started Tutorial](docs/tutorials/01-getting-started.md)
- [API Endpoints Reference](docs/reference/api-endpoints.md) · [CLI Reference](docs/reference/cli.md)
- [Migrate v1 Ratings](docs/how-to/migrate-v1-ratings.md) · [Deploy via AWS CDK](docs/how-to/deploy-aws-cdk.md)
- [Wrapped Visual Design Options](docs/explanation/wrapped-visual-design-options.md) · [Agent Operating Manual](AGENTS.md) · [Delivery Roadmap](docs/project/backlog/ROADMAP.md)
