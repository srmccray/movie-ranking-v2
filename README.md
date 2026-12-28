<p align="center">
  <img src="docs/assets/movie-ranking-logo-master.jpg" alt="Movie Ranking logo" width="96" />
</p>

# Movie Ranking v2

Personal movie watch log, rewatch history, viewing analytics, and Spotify Wrapped–style Year in Review, live at **[movies.stephenmccray.com](https://movies.stephenmccray.com)** and governed end-to-end by **SpecOps** Project Management as Code (PMaC). Integrates with [`identity-service`](https://github.com/srmccray/identity-service) via a Stateless Cookie Backend-for-Frontend (BFF) with Google-only OIDC sign-in (`idp_hint=google`) and `identity-client`.

## Key Capabilities
- **Low-Friction Watch & Rewatch Logging**: Single-line debounced TMDB autocomplete search bar opening a focused Log-Watch Modal (`theater | home | airplane` format defaulting to `home`, unselected initial rating, `Watched-with` companion pills & frequency-ordered vocabulary combobox, tags, `♥` favorite heart, notes, and `One & Done` rewatch exclusion) while keeping default logging strictly 2 taps.
- **3-Mode Library, Bulk Edit & Right-Edge Filter Flyout**: `Detailed Feed`, `Poster Wall`, and `Compact Quick-Edit List` (with multi-select transactional bulk enrichment), `IntersectionObserver` infinite scroll, inline optimistic star/detail edits, DB-first Movie Detail Drawer (`0` live TMDB calls), right-edge Filter Flyout with SVG format chips, and random `Pick a Rewatch`.
- **Watchlist & Recommendations Curation**: Dedicated `Watchlist` tab (with contextual mobile `+ Add` CTA), `+1 Recommender` deduplication merge, already-watched `409` guard, `Unwatched | Watched | All` derived status sync with automatic Watchlist -> Library tag carry-over, filter-aware `Pick a Watch`, `Detailed Feed` / `Compact List` / `Poster Wall` view modes, and `MovieDetailDrawer` recommendation provenance.
- **Time-Scoped Bento Analytics & 17-Dimension Drilldown**: `All-Time`, `Last 12 Months`, and dynamic year scoping with 6-KPI Hero Grid, GitHub-style `ActivityHeatmap`, monthly/weekday cadence, 6-axis polar SVG Genre Breakdown (`Watch Count` / `Average Rating`), smoothed gold-halo Rating Bell Curve, Release Decades, Critic Calibration, Poster-Anchored Auteurs/Cast, Viewing Companions, Indie vs. Blockbuster Budget Scale, `Recommendations & Top Recommenders` hit-rate/split card, and clickable 17-dimension Drilldown Flyout with in-drawer movie push/pop and `Open in Watchlist →` cross-links.
- **10-Chapter Adaptive Year in Review (Wrapped)**: Full-viewport borderless kinetic story stage (`Opening`, `Rhythm`, `Genres`, `Hits`, `Duds`, `Hot Takes`, `Credits`, `Crew`, `Eras & World Passport`, `Hall of Fame Podium`) with 4-beat choreography, adaptive auto-advance story timer, blurred TMDB poster color-wash, and taint-safe HTML5 `<canvas>` PNG summary card export.
- **Theme & Ambient Backdrop System**: `System | Dark | Light` semantic themes plus 5 viewport-fixed ambient backdrops (`Genre Aura`, `Latest Watch`, `Poster Mosaic`, `Velvet Cinema`, `Obsidian Minimal`) in the Account menu.
- **Serverless Cost Discipline (`~$0–$1/mo`)**: ARM64 container Lambda, HTTP API, S3 + CloudFront OAC, SSM secrets, Neon scale-to-zero Postgres, and path-gated CI/CD (`ubuntu-24.04-arm` + scale-to-zero canary probes).

## Architecture & Bounded Contexts
- `src/core/`: Settings (+ AWS SSM overlay), async SQLAlchemy 2.0 (`NullPool` on Lambda), RFC 7807 Problem Details, UTC helpers (`time.py`), pure `OwnerId` and `pkce` helpers.
- `src/composition/`: FastAPI composition root, Identity ACL, Stateless Cookie BFF (`/api/v1/auth/*`), signed `user.deleted` webhook receiver, `/healthz`.
- `src/catalog/`: `MovieMetadataPort`, deterministic `FakeMovieMetadataAdapter`, production `TmdbMovieMetadataAdapter`, `GET /api/v1/movies/search`.
- `src/library/`: Pure `LibraryEntryAggregate` + `WatchRecord` + `WatchlistEntryAggregate`, `queries.py`, `detail_router.py`, `bulk_router.py`, `watchlist_router.py`, and `watchlist_bulk_router.py` (`/api/v1/library/watches*`, `/watchlist*`, & `/movies/{movie_id}`).
- `src/analytics/`: Shared `loader.py` + `dimensions.py`, `dashboard.py` + `dashboard_sections.py` + `dashboard_companions_scale.py` + `dashboard_recommendations.py`, 17-dimension `drilldown.py` + `drilldown_matchers.py` + `drilldown_recommendations.py`, and 10-chapter `wrapped.py` + `wrapped_chapters.py` + `wrapped_posters.py`.
- `src/imports/`: Idempotent v1 Neon JSON export/import with live TMDB metadata re-enrichment and SHA-256 parity verification.
- `web/`: React 18 + strict TypeScript + Vite SPA (`:5173` proxying `/api` to `:8100`), 12 consolidated domain stylesheets (`web/src/styles/`), OpenAPI-generated types, Vitest, and Playwright + Axe E2E.
- `infra/`: AWS CDK v2 TypeScript serverless stack (`MovieRankingV2Stack` + `MovieRankingOidcRoleStack`).

## Quickstart (Under 2 Minutes)
```bash
uv sync --locked
uv run platform-ci hooks install --repo .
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
uv run platform-ci invariants --all
uv run platform-ci supply-chain
uv run platform-ci specops-guard --check-graph
uv run ruff check src tests scripts alembic
uv run ruff format --check src tests scripts alembic
uv run mypy src scripts
uv run pytest
npm --prefix web run test && npm --prefix web run test:e2e
npm --prefix infra test
```

## Documentation
- [Documentation Index](docs/index.md) · [Getting Started Tutorial](docs/tutorials/01-getting-started.md)
- [API Endpoints Reference](docs/reference/api-endpoints.md) · [CLI Reference](docs/reference/cli.md)
- [Migrate v1 Ratings](docs/how-to/migrate-v1-ratings.md) · [Curate Watchlist](docs/how-to/curate-watchlist-recommendations.md) · [Deploy via AWS CDK](docs/how-to/deploy-aws-cdk.md)
- [Wrapped Visual Design Options](docs/explanation/wrapped-visual-design-options.md) · [Agent Operating Manual](AGENTS.md) · [Delivery Roadmap](docs/project/backlog/ROADMAP.md)
