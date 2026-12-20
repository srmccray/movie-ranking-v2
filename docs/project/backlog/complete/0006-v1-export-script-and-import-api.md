---
id: '0006'
title: "Amazon Prime CSV import & v1 Neon export/import API"
status: Complete
prs:
  - "#7"
created: 2026-12-20
persona: Sam
target_bc: imports
dependencies:
  - TASK-0007
governing_adrs:
  - ADR-0021
  - ADR-0023
  - ADR-0025
governing_prds:
  - PRD-0004
  - PRD-0005
governing_stories:
  - US-0006
  - US-0007
---

# TASK-0006: Amazon Prime CSV import & v1 Neon export/import API

## Summary
Implement `src/imports` pure Prime Video CSV parser & title/year scorer (`src/imports/csv_parser.py`), stateful/idempotent Prime CSV upload/review/commit endpoints, read-only v1 Neon JSON export script (`scripts/export_v1.py`), and idempotent v1 JSON import + checksum verification API.

## Mutation & Property Scope
`src/imports/csv_parser.py` (Hypothesis properties + >=80% Mutmut kill score).

## Definition of Done
1. Prime CSV upload filters TV episodes, preserves `Date Watched`, proposes TMDB matches, skips/commits cleanly, and deduplicates repeat uploads.
2. v1 JSON import creates `LibraryEntry` + initial `WatchEvent(watched_at=rated_at, source='v1_migration')` idempotently with matching counts and SHA-256 checksums.
3. Hypothesis property tests cover `src/imports/csv_parser.py`; frontdoor `pytest-bdd` covers `US-0006` and `US-0007`.
