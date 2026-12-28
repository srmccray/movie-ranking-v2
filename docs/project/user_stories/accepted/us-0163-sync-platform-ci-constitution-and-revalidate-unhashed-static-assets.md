---
id: US-0163
title: "Sync platform-ci constitution and revalidate unhashed static assets"
status: Accepted
created: 2026-12-28
persona: Robin
governing_prd: PRD-0017
feature_id: FEAT-CORE-163
---

# US-0163: Sync platform-ci constitution and revalidate unhashed static assets

**As** Robin,
**I want** `AGENTS.md` / `GEMINI.md` / `operating-manual.md` synced with `platform-ci` and unhashed `web/public/` files revalidated on deploy,
**So that** agent governance stays compliant with `platform-ci bootstrap` and browsers never pin stale icons or `site.webmanifest` for a year.

## Acceptance Criteria

```gherkin
Feature: Platform-CI Rule Sync and Static Revalidation

  Scenario: platform-ci bootstrap reports zero AGENTS.md drift
    Given platform-ci bootstrap has refreshed the managed platform-ci block
    When uv run platform-ci bootstrap --dry-run --ci-sha 9cfeb0efaf3af5789a66cc17976f6e37a2e2a0eb --json runs
    Then written is empty and GEMINI.md and docs/operating-manual.md match AGENTS.md

  Scenario: deploy.yml configures static-revalidate-paths for unhashed public files
    Given deploy.yml invokes reusable-deploy-serverless.yml at v0.6.0
    When inspecting jobs.deploy.with.static-revalidate-paths
    Then site.webmanifest and all unhashed PNG icons/logos are listed for no-cache upload
```
