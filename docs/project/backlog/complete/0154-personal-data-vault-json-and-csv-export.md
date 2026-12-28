---
id: '0154'
title: "Personal Data Vault JSON and CSV export endpoint and Account menu controls"
status: Complete
prs:
  - "#258"
created: 2026-12-27
persona: Sam
target_bc: library
dependencies:
  - TASK-0153
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0007
  - ADR-0017
governing_prds:
  - PRD-0015
governing_stories:
  - US-0154
---

# TASK-0154: Personal Data Vault JSON and CSV export endpoint and Account menu controls

## Summary
Deliver 1-click portable library & watchlist exports:

1. **Backend Export (`src/library/export_router.py` or `queries.py` + `router.py`)**: `GET /api/v1/library/export?format=json|csv` returning RFC 4180 CSV (watch log rows) or structured JSON bundle (entries, watches with half-stars/platforms/aspects/undated flags, and watchlist items) with `Content-Disposition: attachment`.
2. **Account Menu UI (`web/src/components/TopNavBar.tsx`)**: Add `"Export JSON"` and `"Export CSV"` actions in the Account popover.

## Generative Property Invariants & Mutation Testing Scope
- Frontdoor API export parity tests + Vitest Account menu download triggers.

## Definition of Done
1. Both JSON and CSV exports include all owner watch & watchlist fields cleanly and pass full preflight.
