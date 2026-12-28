---
id: '0163'
title: "Sync platform-ci AGENTS rules and revalidate unhashed public static assets"
status: Proposed
created: 2026-12-28
persona: Robin
target_bc: core
dependencies:
  - TASK-0162
governing_adrs:
  - ADR-0001
  - ADR-0027
  - ADR-0029
governing_prds:
  - PRD-0017
governing_stories:
  - US-0163
---

# TASK-0163: Sync platform-ci AGENTS rules and revalidate unhashed public static assets

## Summary
Align repository governance and S3 static caching with `platform-ci v0.6.0`:

1. **Bootstrap Constitution Sync (`AGENTS.md`, `GEMINI.md`, `docs/operating-manual.md`)**:
   - Run `uv run platform-ci bootstrap --ci-sha 9cfeb0efaf3af5789a66cc17976f6e37a2e2a0eb` (without `--force`) to refresh `<!-- platform-ci:begin/end -->` (`platform-ci ADR-0016`) and mirror to `GEMINI.md` and `docs/operating-manual.md`.
2. **Deploy Static Revalidation (`.github/workflows/deploy.yml`, `docs/how-to/deploy-aws-cdk.md`)**:
   - Set `static-revalidate-paths: "site.webmanifest apple-touch-icon.png favicon-16x16.png favicon-32x32.png icon-192.png icon-512.png logo-mark.png og-image.png"` so unhashed public assets serve with `Cache-Control: no-cache` while hashed `/assets/*` remain immutable.

## Verification Scope
- `uv run platform-ci bootstrap --dry-run --ci-sha 9cfeb0efaf3af5789a66cc17976f6e37a2e2a0eb --json` reports `"written": []`.
- Full canonical preflight and `build-docs` pass.

## Generative Property Invariants & Mutation Testing Scope
- Governance & workflow slice; zero Python domain modules modified.

## Definition of Done
1. `AGENTS.md`, `GEMINI.md`, and `docs/operating-manual.md` are in sync with zero `platform-ci bootstrap` drift on `AGENTS.md`.
2. `deploy.yml` configures `static-revalidate-paths` and `docs/how-to/deploy-aws-cdk.md` documents it.
