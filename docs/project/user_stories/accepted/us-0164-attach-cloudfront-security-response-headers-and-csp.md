---
id: US-0164
title: "Attach CloudFront security response headers and CSP"
status: Accepted
created: 2026-12-28
persona: Robin
governing_prd: PRD-0017
feature_id: FEAT-INFR-164
---

# US-0164: Attach CloudFront security response headers and CSP

**As** Robin,
**I want** `MovieRankingStack` to attach `platform-cdk` `securityHeaders` and `infra/csp.json` to CloudFront,
**So that** every SPA and API response enforces HSTS, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, and strict CSP with zero stack replacements.

## Acceptance Criteria

```gherkin
Feature: CloudFront Security Response Headers

  Scenario: MovieRankingStack synthesizes ResponseHeadersPolicy across all behaviors
    Given infra/csp.json defines directives allowing self and https://image.tmdb.org
    When MovieRankingStack is synthesized via AWS CDK
    Then an AWS::CloudFront::ResponseHeadersPolicy resource exists with HSTS, nosniff, DENY, and CSP
    And DefaultCacheBehavior plus /api/* and /healthz CacheBehaviors reference ResponseHeadersPolicyId
```
