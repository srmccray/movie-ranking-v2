---
id: '0173'
title: "Document dormant v1-migration archival and verify production OpenAPI omission"
status: Complete
created: 2026-12-28
completed: 2026-12-28
persona: Robin
target_bc: imports
dependencies:
  - TASK-0168
governing_adrs:
  - ADR-0003
  - ADR-0023
governing_prds:
  - PRD-0018
governing_stories:
  - US-0173
prs:
  - '#301'
---

# TASK-0173: Document dormant v1-migration archival and verify production OpenAPI omission

## Summary
Formalize the archival status of the dormant `v1-migration` import endpoint while preserving `src/imports/` and `scripts/{export_v1_ratings,migrate_v1_to_v2}.py` per Custom Invariant #8:

1. **Production OpenAPI Omission Test (`tests/test_milestone33_hardening.py`)**:
   - Assert that when `app_env="production"`, `app.openapi()["paths"]` omits `/api/v1/imports/v1-migration`.
2. **Archival Documentation**:
   - Update `docs/how-to/migrate-v1-ratings.md`, `docs/reference/api-endpoints.md`, `docs/project/adrs/accepted/adr-0023-direct-v1-live-migration.md`, and `scripts/migrate_v1_to_v2.py` `--help` epilog to clearly note production gating (`enable_v1_migration=True` required in non-production environments).

## Verification Scope
- Canonical preflight, `export_openapi.py --check`, Playwright E2E, and `build-docs`.

## Definition of Done
1. Production OpenAPI omission test passes and archival documentation is consistent across Diataxis docs, ADR-0023, and CLI help text.
