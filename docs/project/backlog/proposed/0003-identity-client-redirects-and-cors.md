---
id: '0003'
title: "identity-service: v2 redirect URIs, ports and CORS (G2, G4)"
status: Proposed
created: 2026-12-20
persona: Sam
target_bc: core
governing_adrs:
  - ADR-0016
  - ADR-0020
governing_prds:
  - PRD-0001
  - PRD-0006
governing_stories:
  - US-0001
  - US-0008
---

# TASK-0003: identity-service: v2 redirect URIs, ports and CORS (G2, G4)

## Summary
Update config/clients.movie-ranking.json redirect URIs to /api/v1/auth/callback on :5173, :8100, and movies.stephenmccray.com.

## Definition of Done
1. Cookie BFF sign-in from http://localhost:5173 completes against the :8000 sandbox.
