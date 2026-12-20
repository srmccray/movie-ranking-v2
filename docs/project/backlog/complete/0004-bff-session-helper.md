---
id: '0004'
title: "Cookie BFF auth routes, CSRF enforcement & user.deleted webhook (G1, G8)"
status: Complete
prs:
  - "#4"
created: 2026-12-20
persona: Sam
target_bc: composition
dependencies:
  - TASK-0001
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
Implement pure `src/core/pkce.py` (`S256` PKCE, `sanitize_return_to`, HMAC-signed 5-min state cookie), Identity ACL (`Principal.sub` -> `OwnerId`), Stateless Cookie BFF routes (`/api/v1/auth/{login,callback,refresh,logout,me}` with `X-CSRF-Token` double-submit via `identity-client` and Bearer fallback), and signed `POST /api/v1/webhooks/identity` (`user.deleted` purge port + idempotent event deduplication).

## Mutation & Property Scope
`src/core/pkce.py` (Hypothesis properties + >=80% Mutmut kill score).

## Definition of Done
1. Login redirects with `S256` PKCE and sets signed `HttpOnly` state cookie; callback sets `HttpOnly` access/refresh cookies + `csrf_token`.
2. Unsafe cookie writes without matching `X-CSRF-Token` return 403; Bearer requests remain CSRF-exempt.
3. Signed `user.deleted` webhook purges owner rows idempotently; invalid signature returns 401.
4. Hypothesis property tests cover `src/core/pkce.py`; frontdoor `pytest-bdd` scenarios cover `US-0001` and `US-0002`.
