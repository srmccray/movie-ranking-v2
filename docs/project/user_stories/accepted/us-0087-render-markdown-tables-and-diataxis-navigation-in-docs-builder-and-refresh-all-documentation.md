---
id: '0087'
title: "Render Markdown tables and Diataxis navigation in docs builder and refresh README and all docs through Milestone 13"
status: Accepted
created: 2026-12-22
persona: "Dev"
target_bc: "core"
feature: "FEAT-DOCS-87"
governing_prd: "PRD-0006"
scenarios:
  - "scripts/build_docs.py renders GFM Markdown tables, ordered lists, and Diataxis-grouped sidebar navigation cleanly"
  - "README.md documents all shipped M10-M13 capabilities, retired legacy routes, and valid specops_guard.py flags"
  - "Reference, tutorial, how-to, and explanation docs accurately reflect current CLI flags, API parameters, and architecture"
---

# US-0087 — Render Markdown tables and Diataxis navigation in docs builder and refresh README and all docs through Milestone 13

## Governing PRD
- [`PRD-0006: Local Developer Experience`](../../product/accepted/prd-0006-local-developer-experience.md)

## User Story

**As a** Dev,
**I want** `scripts/build_docs.py` fixed to render Markdown tables, ordered lists, and Diataxis-categorized sidebar navigation, and `README.md` + `docs/` refreshed to match all Milestone 10–14 changes,
**So that** static site docs render properly and contributors never encounter stale setup commands, omitted CLI scripts, or outdated endpoints.

## Acceptance Criteria

```gherkin
Scenario: scripts/build_docs.py renders GFM Markdown tables, ordered lists, and Diataxis-grouped sidebar navigation cleanly
  Given Markdown files in docs/ containing pipe tables and numbered lists
  When running uv run python scripts/build_docs.py --out site
  Then tables compile to <table><thead><tbody> elements, ordered lists compile to <ol>, and the sidebar organizes Diataxis sections without truncating tutorials/ or reference/

Scenario: README.md documents all shipped M10-M13 capabilities, retired legacy routes, and valid specops_guard.py flags
  Given README.md
  When reading feature overview, architecture summary, and preflight commands
  Then Watched-with, Compact List, Bulk Edit, Filter Flyout, Bento Analytics, 14-dimension Drilldown, 10-chapter Wrapped, Themes, Ambient Backdrops, and specops_guard.py --check-graph are accurately documented

Scenario: Reference, tutorial, how-to, and explanation docs accurately reflect current CLI flags, API parameters, and architecture
  Given docs/reference/, docs/tutorials/, docs/how-to/, and docs/explanation/
  When checking API query params, CLI scripts, --ignore-scripts setup, and historical design docs
  Then all parameters, scripts (e2e_harness, lambda_smoke, supply_chain_invariants, install_hooks), and status banners match the codebase
```
