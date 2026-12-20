---
id: '0002'
title: "identity-service: detachable sandbox status contract (G3)"
status: Proposed
created: 2026-12-20
persona: Dev
target_bc: core
governing_adrs:
  - ADR-0020
governing_prds:
  - PRD-0006
governing_stories:
  - US-0008
---

# TASK-0002: identity-service: detachable sandbox status contract (G3)

## Summary
Cross-repo contract with identity-service for machine-readable sandbox status so v2 dev.py can start or reuse :8000.

## Definition of Done
1. v2 dev.py obtains issuer URL and readiness from the sibling sandbox cleanly.
