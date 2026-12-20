---
id: '0008'
title: "Viewing analytics & Prime CSV import slice"
status: Proposed
created: 2026-12-20
persona: Sam
target_bc: analytics
governing_adrs:
  - ADR-0021
  - ADR-0025
governing_prds:
  - PRD-0003
  - PRD-0004
governing_stories:
  - US-0005
  - US-0006
---

# TASK-0008: Viewing analytics & Prime CSV import slice

## Summary
Deliver watched_at activity timeline, rewatch totals, genre breakdown, rating distribution, and idempotent Prime Video CSV import.

## Definition of Done
1. Analytics match seeded WatchEvent history; Prime CSV preserves watch dates and skips/deduplicates cleanly.
