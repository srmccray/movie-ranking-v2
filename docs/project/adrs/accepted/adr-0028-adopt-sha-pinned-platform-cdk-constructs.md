---
id: ADR-0028
title: "Adopt SHA-Pinned platform-cdk Constructs for Infrastructure"
status: Accepted
domain: "Infrastructure & Supply Chain"
date: '2026-12-24'
---

# ADR-0028: Adopt SHA-Pinned platform-cdk Constructs for Infrastructure

## Status
Accepted

## Context
`infra/lib/` holds hand-written copies of constructs that `identity-service` duplicates: the GitHub OIDC deploy and preflight roles (`deploy-role.ts`), custom-domain resolution (`domain.ts`), and CloudFront/HTTP API edge routing (`edge-routing.ts`). They have been extracted into `srmccray/platform-cdk` (`@srmccray/platform-cdk`), a factory library whose consumer-parity tests reproduce this repository's synthesized `MovieRankingV2Stack` and `MovieRankingOidcRoleStack` templates resource for resource. Keeping local copies means fixes and least-privilege improvements drift between services.

## Decision
1. **Exact Git-SHA npm pin**: `infra/package.json` depends on `@srmccray/platform-cdk` as `git+https://github.com/srmccray/platform-cdk.git#<40-char-sha>`, the only git form `platform-ci supply-chain` (`node-pins`) accepts. `npm install --save-exact` rewrites it to `github:` shorthand, so write the spec by hand. `infra/.npmrc` keeps `ignore-scripts=true`, the lockfile is committed, and `aws-cdk-lib`/`constructs` stay at the library's peer versions.
2. **Factories, consumer-owned values**: `MovieRankingStack` composes `createSiteBucket`, `createApiRepository`, `createContainerFunction`, `createEdgeRouting` and `emitStandardOutputs`, and `bin/app.ts` uses `GitHubOidcRoleStack`. Service values stay here: names, SSM prefix, timeout, environment, stage, domain context. The duplicated `infra/lib/{deploy-role,domain,edge-routing}.ts` are deleted.
3. **Zero-replacement cutover**: the swap must synthesize the same resources, properties and outputs as before (CDK `Metadata` excepted). `cdk diff` against both live stacks must report 0 replacements and 0 deletions (`platform-ci aws-preflight --fail-on-replacement`). New resources, such as `ApiMonitoring`, land in a separate additive PR.
4. **Upgrades are explicit**: bump the SHA in a dedicated PR with its own `cdk diff` evidence, taken from platform-cdk `docs/reference/releases.md`.

## Consequences
- Removes about 400 lines of duplicated CDK code and shares fixes with `identity-service` and future services.
- The infra build depends on a public GitHub tarball at a fixed SHA. `npm ci` fetches it over HTTPS and needs no credentials.
- Construct ids and physical names are pinned by the library's parity tests, so an accidental replacement fails upstream CI before it reaches this repository.
