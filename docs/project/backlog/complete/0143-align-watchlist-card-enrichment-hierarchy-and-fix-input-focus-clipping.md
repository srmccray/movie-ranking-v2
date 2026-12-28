---
id: '0143'
title: "Align Watchlist Detailed Feed card hierarchy and fix clipped input focus/hover rings and accordion popovers"
status: Complete
prs: ["#235"]
created: 2026-12-27
persona: Quinn
target_bc: web
dependencies:
  - TASK-0139
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0021
  - ADR-0025
governing_prds:
  - PRD-0013
governing_stories:
  - US-0143
---

# TASK-0143: Align Watchlist Detailed Feed card hierarchy and fix clipped input focus/hover rings and accordion popovers

## Summary
Align `WatchlistCard` with `MovieCard` + `MovieCardDetails` and eliminate clipped double gold focus/hover outlines on inputs inside accordions (`<400` lines/file):

1. **`web/src/components/WatchlistEnrichmentFields.tsx` & `WatchlistCard.tsx`**:
   - Extract reusable `WatchlistEnrichmentFields` wrapped in `.enrichment-panel` (`background: var(--bg-canvas)`, `padding: 12px`, `border: 1px solid var(--border-subtle)`).
   - Keep `+ Log Watch` / `Watched · X ★` on the primary status row, move `+ Details` / `Edit details` / `Close details` to `.btn-link` inline with `<WatchPillsRow>`, and hide `.watch-note-preview` while editing (`!detailsOpen`).
2. **Input Focus/Hover & Accordion Overflow (`app.css`, `motion.css`, `AnimatedAccordion.tsx`)**:
   - Style `.input:focus-visible` with non-clipping gold border + ring (`border-color: var(--star-gold); box-shadow: 0 0 0 2px var(--active-ring); outline: none;`) so `overflow: hidden` containers never slice off outer `outline-offset` edges or conflict with `.input:hover`.
   - Allow settled open accordions to show floating `.token-suggestions-list` menus without clipping.

## Verification Scope
- Vitest + Playwright WCAG AA verification of `WatchlistCard` details toggle, `.enrichment-panel`, focus/hover styling, and token autocomplete dropdown visibility.

## Generative Property Invariants & Mutation Testing Scope
- Pure frontend UI/CSS slice covered by Vitest and Playwright WCAG 2.1 AA (`@axe-core/playwright`); no Python domain modules modified.

## Definition of Done
1. `WatchlistCard` matches `MovieCardDetails` inline hierarchy inside `.enrichment-panel`, and `.input:focus-visible` / settled accordions render without clipping or double borders.
2. Full Python, Web, Infra, and SpecOps preflight passes with all `.css` files `<300` lines and all `.tsx` files `<400` lines.
