---
id: '0156'
title: "Filter watches by missing enrichment details and verify E2E and Diataxis documentation"
status: Accepted
created: 2026-12-27
persona: "Robin"
target_bc: "web"
feature: "FEAT-WEB-156"
governing_prd: "PRD-0015"
scenarios:
  - "Movies filter flyout surfaces missing-detail watches for rapid backfill and passes WCAG AA E2E checks"
---

# US-0156 — Filter watches by missing enrichment details and verify E2E and Diataxis documentation

## Governing PRD
- [`PRD-0015: Personal Data Vault Export and Vocabulary Hygiene`](../../product/accepted/prd-0015-personal-data-vault-and-vocabulary-hygiene.md)

## User Story

**As a** Robin,
**I want** missing-details backfill filters verified end-to-end with WCAG AA axe checks and up-to-date Diataxis documentation,
**So that** vault export, vocabulary hygiene, and historical backfill flows remain reliable and well-documented.

## Acceptance Criteria

```gherkin
Scenario: Movies filter flyout surfaces missing-detail watches for rapid backfill and passes WCAG AA E2E checks
  Given watches with and without watch_format, watch_platform, watched_with, or standout_aspects/notes
  When selecting a Missing Details filter in LibraryFilterFlyout and running Playwright E2E
  Then matching unenriched watches appear cleanly and Account export, Vocabulary Manager, and filter controls pass axe checks
```
