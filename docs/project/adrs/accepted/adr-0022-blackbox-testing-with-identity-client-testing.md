---
id: ADR-0022
title: "Blackbox Tests via the Frontdoor Using identity_client.testing and Playwright BDD"
status: Accepted
domain: "Quality"
date: '2026-12-20'
---

# ADR-0022: Blackbox Tests via the Frontdoor Using identity_client.testing and Playwright BDD

## Status
Accepted

## Context
Extends ADR-0003 and ADR-0006 to authentication and browser flows without private mocks.

## Decision
API blackbox tests call public HTTP routes against real PostgreSQL 16 using tokens minted by `identity_client.testing.LocalIssuer` and webhooks signed by `sign_test_webhook`. Domain aggregates maintain Hypothesis `@given(...)` property tests. Playwright BDD tests exercise end-to-end flows including Cookie BFF login and `X-CSRF-Token` checks.

## Consequences
- High confidence that auth, CSRF, persistence, and UI work together through real frontdoors.
