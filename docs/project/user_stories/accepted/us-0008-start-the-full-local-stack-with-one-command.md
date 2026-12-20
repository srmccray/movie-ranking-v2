---
id: '0008'
title: "Start the full local stack with one command"
status: Accepted
created: 2026-12-20
persona: "Dev"
target_bc: "core"
feature: "FEAT-CORE-08"
governing_prd: "PRD-0006"
scenarios:
  - "Up brings up app and identity sandbox"
  - "Doctor reports readiness"
  - "Tests pass offline"
---

# US-0008 — Start the full local stack with one command

## Governing PRD
- [`PRD-0006: Local Developer Experience`](../../product/accepted/prd-0006-local-developer-experience.md)

## User Story

**As a** Dev,
**I want** to "Start the full local stack with one command",
**So that** the core context delivers the PRD outcome through its public frontdoor.

## Acceptance Criteria

```gherkin
Scenario: Up brings up app and identity sandbox
  Given a clean clone with prerequisites installed
  When I run `scripts/dev.py up`
  Then within two minutes the v2 API (`:8100`), Vite web (`:5173`), and sibling identity sandbox (`:8000`) respond healthy and sign-in works
```

```gherkin
Scenario: Doctor reports readiness
  Given the stack is running
  When I run dev.py doctor --json
  Then every check reports ok
```

```gherkin
Scenario: Tests pass offline
  Given no network access
  When I run the test suite
  Then all tests pass using fake TMDB and LocalIssuer
```
