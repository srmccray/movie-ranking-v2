---
id: '0009'
title: "Low-cost AWS CDK, Lambda, CloudFront & Neon deploy"
status: Proposed
created: 2026-12-20
persona: Sam
target_bc: infra
governing_adrs:
  - ADR-0018
  - ADR-0019
governing_prds:
  - PRD-0008
governing_stories:
  - US-0010
---

# TASK-0009: Low-cost AWS CDK, Lambda, CloudFront & Neon deploy

## Summary
Provision ARM64 Lambda, HTTP API, CloudFront/S3 OAC, SSM secrets, 14-day logs, and Neon scale-to-zero targeting <$2/month ceiling.

## Definition of Done
1. Offline cdk synth and template tests pass; CI deploy applies migrations and healthz returns 200.
