---
id: '0141'
title: "Watchlist Playwright E2E BDD, WCAG AA axe suite, and Diataxis documentation refresh"
status: Accepted
created: 2026-12-27
persona: "Robin"
target_bc: "web"
feature: "FEAT-WEB-141"
governing_prd: "PRD-0013"
scenarios:
  - "Playwright E2E suite verifies Watchlist creation, filtering, auto-watched sync, and Analytics cross-links with zero axe violations"
  - "Diataxis documentation and README reflect Watchlist endpoints and workflows"
---

# US-0141 — Watchlist Playwright E2E BDD, WCAG AA axe suite, and Diataxis documentation refresh

## Governing PRD
- [`PRD-0013: Watchlist and Recommendations`](../../product/accepted/prd-0013-watchlist-and-recommendations.md)

## User Story

**As a** Robin,
**I want** an end-to-end Playwright BDD + `@axe-core/playwright` WCAG AA suite covering the Watchlist lifecycle and updated Diataxis documentation,
**So that** the Watchlist feature is verified front-to-back and documented accurately.

## Acceptance Criteria

```gherkin
Scenario: Playwright E2E suite verifies Watchlist creation, filtering, auto-watched sync, and Analytics cross-links with zero axe violations
  Given the running local harness with seeded user session
  When executing the Watchlist Playwright E2E suite
  Then all recommendation, filter, pick, watch-sync, and Analytics recommender journeys pass with zero critical/serious axe violations

Scenario: Diataxis documentation and README reflect Watchlist endpoints and workflows
  Given updated docs/reference/api-endpoints.md, docs/how-to/, and README.md
  When running platform-ci build-docs
  Then the static documentation site compiles cleanly with zero broken links
```
