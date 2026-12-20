---
id: '0004'
title: "Cookie BFF auth routes, CSRF enforcement & user.deleted webhook (G1, G8)"
status: Proposed
created: 2026-12-20
persona: Sam
target_bc: web
governing_adrs:
  - ADR-0015
  - ADR-0016
  - ADR-0022
governing_prds:
  - PRD-0001
governing_stories:
  - US-0001
  - US-0002
---

# TASK-0004: Cookie BFF auth routes, CSRF enforcement & user.deleted webhook (G1, G8)

## Summary
Implement /api/v1/auth/{login,callback,refresh,logout,me} Cookie BFF, X-CSRF-Token checks via identity-client, and signed user.deleted purge.

## Definition of Done
1. Login sets HttpOnly cookies and csrf_token; refresh rotates tokens; missing X-CSRF-Token returns 403; user.deleted purges owner rows.
