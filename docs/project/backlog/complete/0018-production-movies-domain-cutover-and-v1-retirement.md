---
id: '0018'
title: "Production cutover to movies.stephenmccray.com & v1 retirement"
status: Complete
prs:
  - "#24"
created: 2026-12-21
persona: Sam
target_bc: infra
dependencies:
  - TASK-0016
  - TASK-0017
governing_adrs:
  - ADR-0018
  - ADR-0019
  - ADR-0023
governing_prds:
  - PRD-0005
  - PRD-0008
governing_stories:
  - US-0021
  - US-0023
---

# TASK-0018: Production cutover to movies.stephenmccray.com & v1 retirement

## Summary
Swapped production domain defaults across CDK, SSM bootstrap, `register_oidc_client.py --replace-redirect-uris`, smoke/canary workflows, and active docs to `https://movies.stephenmccray.com`; decommissioned v1 `MovieRankingStack`, `/movie-ranking/prod/*` SSM secrets, Neon `hidden-leaf-23380090`, and archived `srmccray/movie-ranking` after saving a zero-secret v1 JSON backup.

## Definition of Done
1. `https://movies.stephenmccray.com` serves `/` (`HTTP 200`), `/healthz?check_db=true` (`HTTP 200`), `/api/v1/auth/login` (`HTTP 302` OIDC redirect), and passes `canary.yml`.
2. v1 `MovieRankingStack`, `/movie-ranking/prod/*` SSM parameters, Neon `hidden-leaf-23380090`, and `srmccray/movie-ranking` are retired cleanly.
