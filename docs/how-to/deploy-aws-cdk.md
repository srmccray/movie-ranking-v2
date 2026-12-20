---
title: Deploy Serverless Stack via AWS CDK
diataxis_type: how-to
---

# How to Deploy Serverless Stack via AWS CDK

Movie Ranking v2 targets **~$0–$1/month** (`<$2/month` ceiling) for sporadic personal usage (`PRD-0008`, `ADR-0018`, `ADR-0019`):
- **Neon Postgres**: Scale-to-zero after 5 minutes idle; pooled URL at runtime (`NullPool`), unpooled URL for Alembic migrations.
- **ARM64 Python 3.13 Lambda + API Gateway HTTP API**: Zero VPC / NAT Gateway; 14-day CloudWatch log retention.
- **S3 + CloudFront OAC**: Single origin serving the Vite SPA and proxying `/api/*` + `/healthz` with caching disabled so Cookie BFF cookies stay same-origin.

## 1. Provision SSM Secrets
Store production secrets as `SecureString` parameters under `/movie-ranking-v2/prod/` (never in Lambda environment variables):
- `DATABASE_URL`
- `IDENTITY_ISSUER` (`https://auth.stephenmccray.com`)
- `IDENTITY_CLIENT_ID` (`movie-ranking-web`)
- `IDENTITY_WEBHOOK_SECRET`
- `BFF_STATE_SIGNING_KEY`
- `TMDB_MODE` (`http`) and `TMDB_API_KEY`

## 2. Verify & Synthesize CDK Stack
```bash
npm --prefix infra ci
npm --prefix infra test
npm --prefix infra run synth
```

## 3. Build Frontend & Deploy
```bash
npm --prefix web run build
npx --prefix infra cdk deploy
```
