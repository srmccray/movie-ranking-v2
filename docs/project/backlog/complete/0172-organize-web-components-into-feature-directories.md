---
id: '0172'
title: "Organize web/src/components into feature directories"
status: Complete
created: 2026-12-28
completed: 2026-12-28
persona: Robin
target_bc: web
dependencies:
  - TASK-0167
governing_adrs:
  - ADR-0002
  - ADR-0007
governing_prds:
  - PRD-0018
governing_stories:
  - US-0172
prs:
  - '#299'
---

# TASK-0172: Organize web/src/components into feature directories

## Summary
Organize the flat 67-file `web/src/components/` directory into 6 cohesive feature subdirectories:

1. **Feature Directories**:
   - Group components into `web/src/components/{common,library,watchlist,analytics,rankings,wrapped}/`.
2. **Import & Doc Updates**:
   - Rewrite all relative imports across `web/src/**/*.{ts,tsx}` and update `docs/explanation/architecture-and-polyrepo-boundaries.md`.

## Verification Scope
- Canonical preflight (`npm --prefix web run lint`, `typecheck`, `test`, Python checks), Playwright E2E, and `build-docs`.

## Definition of Done
1. All 67 components live under `web/src/components/{common,library,watchlist,analytics,rankings,wrapped}/` with zero broken imports and all unit + E2E tests green.
