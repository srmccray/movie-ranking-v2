---
id: ADR-0019
title: "Serverless Hosting: ARM64 Lambda, HTTP API, CloudFront/S3 via AWS CDK"
status: Accepted
domain: "Infrastructure"
date: '2026-12-20'
---

# ADR-0019: Serverless Hosting: ARM64 Lambda, HTTP API, CloudFront/S3 via AWS CDK

## Status
Accepted

## Context
Usage is sporadic (~1x/week average, ~1x/day max), so fixed monthly compute/VPC charges are unacceptable.

## Decision
Host FastAPI on ARM64 AWS Lambda container images (`DockerImageFunction` + ECR + `live` alias) behind API Gateway HTTP API, and serve the Vite SPA from S3 behind CloudFront OAC (single origin for BFF cookies with a viewer-request `SpaRewriteFunction`), managed in AWS CDK TypeScript (`MovieRankingOidcRoleStack` + `MovieRankingV2Stack`) and deployed from CI with unpooled Alembic migrations, `/healthz?check_db=true` deep smoke checks, and automatic `live` alias rollback. Route53 (`stephenmccray.com`) provisions `movies-2.stephenmccray.com` initially (configurable to swap cleanly to `movies.stephenmccray.com` when decommissioning v1). Store secrets in SSM Parameter Store (`SecureString`). Omit VPC/NAT Gateways and cap CloudWatch log retention at 14 days. Target **~$0–$1/month expected spend (<$2/month ceiling)**.

## Consequences
- Near-zero idle spend and reproducible infra. Cold starts (~1–2s with Neon wake) are handled gracefully with frontend loading skeletons.
