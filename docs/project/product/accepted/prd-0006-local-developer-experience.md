---
id: '0006'
title: Local Developer Experience
status: Accepted
created: 2026-12-20
target_persona: Dev
component: core
---

# PRD-0006 — Local Developer Experience

## Who this is for

- **Dev**: Clone to running app with sign-in in under two minutes via one command.

## What the person cannot do today

- Local setup requires deployed services or many manual steps.

## What good looks like

1. One command (`scripts/dev.py up`) starts v2 Postgres, starts/reuses sibling `../identity-service` sandbox (`:8000`), applies migrations, seeds data, and runs v2 API (`:8100`) + Vite web (`:5173` proxying `/api`).
2. Fast `--offline` mode and test default using `identity_client.testing.LocalIssuer` and a fake TMDB.
3. `scripts/dev.py doctor --json` diagnoses readiness; hot reload for API and web.

## What this does not do

- Deploying to AWS from a laptop.

## Checkable Outcomes

1. Clone to signed-in running app in under 2 minutes on a warm machine (prereqs installed).
2. `dev.py doctor --json` reports all green.
3. The full test suite runs with zero network access.
4. v2 ports (`5173` web, `8100` API) never collide with `identity-service` (`8000`).

## Linked User Stories

- [`US-0008`: Start the full local stack with one command](../../user_stories/accepted/us-0008-start-the-full-local-stack-with-one-command.md)
- [`US-0036`: Refresh README and Diataxis documentation to match shipped architecture and APIs](../../user_stories/accepted/us-0036-refresh-readme-and-diataxis-documentation.md)
- [`US-0087`: Render Markdown tables and Diataxis navigation in docs builder and refresh README and all docs through Milestone 13](../../user_stories/accepted/us-0087-render-markdown-tables-and-diataxis-navigation-in-docs-builder-and-refresh-all-documentation.md)
- [`US-0114`: Supersede ADR-0024 and fix stale local-script references in docs](../../user_stories/accepted/us-0114-supersede-adr-0024-and-fix-stale-local-script-references-in-docs.md)

## Implementing Backlog Tasks

- [`TASK-0001`: Initial Architecture Spike and System Foundation](../../backlog/complete/0001-initial-architecture-spike-and-setup.md)
- [`TASK-0032`: Comprehensive README and Diataxis documentation refinement](../../backlog/complete/0032-comprehensive-readme-and-diataxis-documentation-refinement.md)
- [`TASK-0087`: Fix scripts/build_docs.py table/list & Diataxis sidebar renderer and refresh README.md + docs/ through Milestone 13](../../backlog/complete/0087-fix-build-docs-table-and-sidebar-renderer-and-refresh-readme-and-diataxis-docs.md)
- [`TASK-0114`: Supersede ADR-0024 and fix stale local-script references in docs](../../backlog/complete/0114-supersede-adr-0024-and-fix-stale-local-script-references-in-docs.md)
