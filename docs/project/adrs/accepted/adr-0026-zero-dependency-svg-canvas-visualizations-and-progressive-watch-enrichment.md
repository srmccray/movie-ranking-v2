---
id: ADR-0026
title: "Zero-Dependency SVG/Canvas Visualizations and Progressive Watch Enrichment"
status: Accepted
domain: "Frontend & Domain Model"
date: '2026-12-21'
---

# ADR-0026: Zero-Dependency SVG/Canvas Visualizations and Progressive Watch Enrichment

## Status
Accepted

## Context
Milestones 8 and 9 introduce infinite scroll, a polar genre spiderweb radar chart, progressive watch enrichment (`notes`, `would_not_rewatch`, `watch_format`, `is_favorite`, `tags`), a responsive cinema UI revamp, and a Spotify Wrapped–style Year in Review with downloadable summary cards. Adding heavy third-party charting or UI libraries would bloat Lambda/CloudFront bundles and complicate strict lockfile pinning (`ADR-0011`), while adding mandatory form fields to quick-add would violate Sam's low-friction logging goal.

## Decision
1. **Zero Heavy Frontend Visualization/UI Dependencies**: Implement the genre spiderweb radar chart using native polar SVG, the Year-in-Review story deck and PNG summary card export using native DOM + HTML5 `<canvas>`, and infinite scroll using browser `IntersectionObserver`. Zero third-party charting or UI-framework npm runtime dependencies are added.
2. **Aggregate Placement of Progressive Watch Enrichment (`ADR-0025` Extension)**:
   - Viewing-instance attributes (`notes`, `would_not_rewatch`, `watch_format`) live on `WatchEvent` (`watch_events`) so each rewatch can record its own context independently.
   - Film-level curation attributes (`is_favorite`, `tags`) live on `LibraryEntry` (`library_entries`).
   - All enrichment inputs are optional and tucked behind progressive disclosure (`"+ Add details"` / inline drawer) so quick-add remains 2 taps (`1–5 ★` + `Save Watch`).

## Consequences
- Keeps npm dependencies strictly pinned and minimal, maintains full WCAG 2.1 AA DOM/SVG control, and extends `ADR-0025` without breaking existing quick-add payloads.
