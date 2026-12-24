---
title: Getting Started Locally
diataxis_type: tutorial
---

# Getting Started Locally

Run Movie Ranking v2 locally in under 2 minutes with zero external network dependencies.

## Prerequisites
- Python **3.13+** and [`uv`](https://docs.astral.sh/uv/)
- Node.js **22+**
- Docker (optional; required for PostgreSQL 16, or pass `--db sqlite` for local SQLite)

## 1. Install Dependencies, Hooks & Check Readiness
```bash
uv sync --locked
npm --prefix web ci --ignore-scripts
npm --prefix infra ci --ignore-scripts
uv run platform-ci hooks install --repo .
uv run python scripts/dev.py doctor --json
```

## 2. Start Backend (`:8100`) & Frontend (`:5173`)
```bash
# Offline mode (uses FakeMovieMetadataAdapter + LocalIssuer):
uv run python scripts/dev.py up --db sqlite --offline

# In a second terminal:
npm --prefix web run dev
```
Vite proxies `/api/*` and `/healthz` from `http://localhost:5173` to `http://127.0.0.1:8100`, keeping Cookie BFF sessions same-origin without CORS configuration.

## 3. Run Verification Gates
```bash
uv run platform-ci invariants --all
uv run platform-ci supply-chain
uv run platform-ci specops-guard --check-graph
uv run ruff check src tests scripts alembic
uv run ruff format --check src tests scripts alembic
uv run mypy src scripts
uv run pytest
npm --prefix web run lint && npm --prefix web run typecheck && npm --prefix web run test
npm --prefix web run test:e2e
npm --prefix infra test
```
