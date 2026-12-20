---
id: '0005'
title: "Verify v1 user id becomes the JWT sub (G5)"
status: Proposed
created: 2026-12-20
persona: Sam
target_bc: imports
governing_adrs:
  - ADR-0015
  - ADR-0023
governing_prds:
  - PRD-0005
governing_stories:
  - US-0007
---

# TASK-0005: Verify v1 user id becomes the JWT sub (G5)

## Summary
Run POST /v1/admin/migrations/users in the local identity sandbox and decode the issued EdDSA token.

## Definition of Done
1. Verified whether v1 user UUID equals JWT sub or documented mapping step.
