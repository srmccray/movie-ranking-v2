---
id: US-0170
title: "Enforce local Vite and Playwright CSP parity with CI resilience"
status: Accepted
created: 2026-12-28
persona: Quinn
governing_prd: PRD-0018
feature_id: FEAT-WEB-170
---

# US-0170: Enforce local Vite and Playwright CSP parity with CI resilience

**As** Quinn,
**I want** Vite dev and preview servers to serve `infra/csp.json` and Playwright E2E to fail on any `securitypolicyviolation` event (with CI retry headroom),
**So that** Content-Security-Policy regressions are caught locally before reaching CloudFront.

## Acceptance Criteria

```gherkin
Feature: Local CSP Parity & E2E Resilience

  Scenario: Vite serves infra/csp.json and Playwright rejects injected inline scripts
    Given web/vite.config.ts reads infra/csp.json via web/csp.ts
    When Playwright loads the app and runs all E2E specs with the auto cspGuard fixture
    Then the HTTP response includes Content-Security-Policy without unsafe-inline
    And any injected inline script triggers a blocked securitypolicyviolation while normal specs record zero violations
```
