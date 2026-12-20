# Movie Ranking v2

A ground-up rewrite of Movie Ranking, managed via **SpecOps** Project Management as Code (PMaC), integrating [`identity-service`](https://github.com/srmccray/identity-service) via a Stateless Cookie Backend-for-Frontend (BFF) and `identity-client`.

## Architecture & Bounded Contexts
- `src/core/`: Settings (+ AWS SSM overlay), async SQLAlchemy 2.0 (`NullPool` on Lambda), RFC 7807 Problem Details, pure `OwnerId` and `pkce` helpers.
- `src/composition/`: FastAPI composition root, Identity ACL, Stateless Cookie BFF (`/api/v1/auth/*`), signed `user.deleted` webhook receiver, `/healthz`.
- `src/catalog/`: `MovieMetadataPort`, deterministic `FakeMovieMetadataAdapter`, production `TmdbMovieMetadataAdapter`, `GET /api/v1/movies/search`.
- `src/library/`: Pure `LibraryEntryAggregate` + `WatchEvent(watched_at, rating 1..5, source)` aggregate supporting rewatches without overwriting history.
- `src/analytics/`: Rolling-year activity timeline, rewatch totals, genre breakdown, and `1–5` rating distribution.
- `src/imports/`: Amazon Prime Video CSV preview/commit and idempotent v1 Neon JSON export/import + SHA-256 parity verification.
- `web/`: React 18 + strict TypeScript + Vite SPA (`:5173` proxying `/api` to `:8100`), WCAG AA tokens, OpenAPI-generated types, Playwright + Axe E2E.
- `infra/`: AWS CDK v2 TypeScript serverless stack (ARM64 Python 3.13 Lambda, HTTP API, S3 + CloudFront OAC, SSM secrets, 14-day logs, zero VPC/NAT targeting `<$2/mo`).

## Quickstart (Under 2 Minutes)
```bash
uv sync --locked
uv run python scripts/dev.py doctor --json
uv run python scripts/dev.py up --db sqlite --offline
```
In another terminal:
```bash
npm --prefix web ci
npm --prefix web run dev
```
Open `http://localhost:5173`.

## Documentation
- [Documentation Index](docs/index.md) · [Getting Started Tutorial](docs/tutorials/01-getting-started.md)
- [API Endpoints Reference](docs/reference/api-endpoints.md) · [CLI Reference](docs/reference/cli.md)
- [Migrate v1 Ratings](docs/how-to/migrate-v1-ratings.md) · [Deploy via AWS CDK](docs/how-to/deploy-aws-cdk.md)
- [Agent Operating Manual](AGENTS.md) · [Delivery Roadmap](docs/project/backlog/ROADMAP.md)
