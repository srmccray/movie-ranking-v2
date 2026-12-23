---
id: '0087'
title: "Fix scripts/build_docs.py table/list & Diataxis sidebar renderer and refresh README.md + docs/ through Milestone 13"
status: Complete
prs: ["#134"]
created: 2026-12-22
persona: Dev
target_bc: core
dependencies:
  - TASK-0075
  - TASK-0076
  - TASK-0086
governing_adrs:
  - ADR-0001
  - ADR-0020
  - ADR-0024
governing_prds:
  - PRD-0006
governing_stories:
  - US-0087
---

# TASK-0087: Fix scripts/build_docs.py table/list & Diataxis sidebar renderer and refresh README.md + docs/ through Milestone 13

## Summary
1. **Upgrade `scripts/build_docs.py`**: Add GFM Markdown table (`<table><thead><tbody>`) and ordered list (`<ol><li>`) rendering, and group sidebar navigation by Diataxis category (`Tutorials`, `How-To`, `Reference`, `Explanation`, `Project`) instead of truncating at `md_files[:35]`.
2. **Refresh `README.md`**: Document all M10–M14 features (Watched-with, Compact List, Bulk Edit, Filter Flyout, Bento Analytics, 14-dimension Drilldown, 10-chapter Wrapped, Themes, 5 Ambient Backdrops), updated backend routers, retired legacy routes, and `specops_guard.py --check-graph`.
3. **Refresh Diataxis Docs**: Update `docs/reference/api-endpoints.md`, `docs/reference/cli.md` (adding `e2e_harness.py`, `lambda_smoke.py`, `supply_chain_invariants.py`, `install_hooks.sh`), `docs/tutorials/01-getting-started.md` (`--ignore-scripts`, `install_hooks.sh`), `docs/how-to/bootstrap-project.md`, `docs/explanation/project-management-as-code.md`, `docs/explanation/identity-integration-gap-analysis.md`, and `docs/explanation/wrapped-visual-design-options.md`.

## Definition of Done
1. `uv run python scripts/build_docs.py --out site`, `spec-ops docs build`, and `ci_invariants.py --all` pass with zero broken links and clean rendered HTML tables/nav.
