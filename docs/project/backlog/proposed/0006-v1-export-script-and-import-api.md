---
id: '0006'
title: "v1 export script and v2 import API"
status: Proposed
created: 2026-12-20
persona: Sam
target_bc: imports
governing_adrs:
  - ADR-0023
  - ADR-0025
governing_prds:
  - PRD-0005
governing_stories:
  - US-0007
---

# TASK-0006: v1 export script and v2 import API

## Summary
Throwaway read-only v1 Neon JSON export script + idempotent v2 import endpoint creating LibraryEntry and initial WatchEvent(watched_at=rated_at).

## Definition of Done
1. Counts and SHA-256 checksums match for a fixture export; re-running import is idempotent.
