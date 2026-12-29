---
title: Deploy Serverless Stack via AWS CDK
diataxis_type: how-to
---

# How to Deploy Serverless Stack via AWS CDK

Movie Ranking v2 targets **~$0–$1/month** (`<$2/month` ceiling) for sporadic personal usage (`PRD-0008`, `ADR-0018`, `ADR-0019`):
- **Neon Postgres**: Scale-to-zero after 5 minutes idle; pooled `DATABASE_URL` at runtime (`NullPool`), unpooled `DATABASE_URL_UNPOOLED` for Alembic migrations.
- **ARM64 Container Lambda (`MovieRankingV2Stack`) + HTTP API + `live` alias**: Zero VPC / NAT Gateway; 14-day CloudWatch log retention; ECR `maxImageCount: 10`.
- **S3 + CloudFront OAC + SPA Rewrite + Route53/ACM**: Single origin serving the Vite SPA at `movies.stephenmccray.com` (configurable via `DOMAIN_NAME`) and proxying `/api/*` + `/healthz` with caching disabled.
- **GitHub OIDC Roles (`MovieRankingOidcRoleStack`)**: `movie-ranking-v2-deploy` and `movie-ranking-v2-preflight` scoped to `srmccray/movie-ranking-v2`.

Both stacks are composed from [`@srmccray/platform-cdk`](https://github.com/srmccray/platform-cdk) factories, pinned in `infra/package.json` by 40-char commit SHA (`ADR-0028`). To upgrade, take a SHA from platform-cdk's `docs/reference/releases.md` and write it by hand as `git+https://github.com/srmccray/platform-cdk.git#<sha>`, because `npm install --save-exact` rewrites it to `github:` shorthand, which `platform-ci supply-chain` rejects. Then run `npm --prefix infra install --ignore-scripts` and attach a `cdk diff` showing 0 replacements to the upgrade PR.

## 1. Provision SSM Secrets
Store production secrets as `SecureString` parameters under `/movie-ranking-v2/prod/` using `scripts/bootstrap_ssm.py`:
```bash
uv run python scripts/bootstrap_ssm.py --copy-tmdb-key-from-ssm /movie-ranking/prod/TMDB_API_KEY --apply
```

## 2. Register OIDC Redirect URI on Identity Service
```bash
uv run python scripts/register_oidc_client.py --admin-key-ssm /identity-service/prod/ADMIN_API_KEY --apply
```

## 3. Deploy OIDC Roles & Verify CDK Synth
```bash
npm --prefix infra ci --ignore-scripts
npm --prefix infra test
(cd infra && npx cdk diff MovieRankingOidcRoleStack)
(cd infra && npx cdk deploy MovieRankingOidcRoleStack --require-approval never)
(cd infra && npx cdk diff MovieRankingOidcRoleStack)
```
Both `movie-ranking-v2-deploy` and `movie-ranking-v2-preflight` use least-privilege IAM policies scoped to the `hnb659fds` CDK bootstrap qualifier, `movie-ranking-v2-*` policies/roles, and the repository's CloudFront/ACM/Route53 resources.

## 4. Trigger CI/CD Rollout
Set repository secrets (`AWS_DEPLOY_ROLE_ARN`, `AWS_PREFLIGHT_ROLE_ARN`) and variables (`HOSTED_ZONE_ID`, `DOMAIN_NAME`, `ENABLE_CDK_DEPLOY=true`, `ENABLE_SMOKE_CHECK=true`), then push to `main` or dispatch `.github/workflows/deploy.yml`.

- **Path-gated deploys**: `deploy.yml` triggers only on deployable runtime/web/infra/migration changes (skipping `docs/`-only PRs and merges), while `ci.yml` runs a fast SpecOps invariant gate on docs PRs and parallel cached jobs (including native `ubuntu-24.04-arm` container builds) on code PRs.
- **Static root-asset revalidation**: `deploy.yml` passes `static-revalidate-paths` (`site.webmanifest`, favicons, icons, `logo-mark.png`, `og-image.png`) to `reusable-deploy-serverless.yml` so CloudFront invalidates unhashed root assets alongside `index.html` after S3 sync.
- **CloudFront edge security headers & CSP (`infra/csp.json`)**: `MovieRankingStack` loads `infra/csp.json` via `sitePolicy()` and passes `securityHeaders` to `platform-cdk` `createEdgeRouting(...)`, attaching a single `AWS::CloudFront::ResponseHeadersPolicy` (HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and strict CSP allowing `'self'` and `https://image.tmdb.org` images) across the SPA default behavior plus `/api/*` and `/healthz`.
- **Neon scale-to-zero canary**: `.github/workflows/canary.yml` probes `/healthz` (`--no-check-db`) hourly to verify CloudFront/API/Lambda health without waking Neon Postgres, and runs `?check_db=true` once daily at 14:00 UTC (or on manual dispatch).
