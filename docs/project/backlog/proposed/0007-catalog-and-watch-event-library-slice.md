---
id: '0007'
title: "Catalog port, WatchEvent library & mobile quick-add UI"
status: Proposed
created: 2026-12-20
persona: Sam
target_bc: library
governing_adrs:
  - ADR-0017
  - ADR-0021
  - ADR-0025
governing_prds:
  - PRD-0002
  - PRD-0009
governing_stories:
  - US-0003
  - US-0004
  - US-0011
  - US-0012
---

# TASK-0007: Catalog port, WatchEvent library & mobile quick-add UI

## Summary
Implement MovieMetadataPort (TMDB + fixture fake), LibraryEntry/WatchEvent aggregate with rewatches and watch dates, and accessible mobile-first quick-add UI.

## Definition of Done
1. Quick-add logs watch date + 1-5 rating; rewatches append WatchEvent without overwriting; Playwright axe a11y checks pass.
