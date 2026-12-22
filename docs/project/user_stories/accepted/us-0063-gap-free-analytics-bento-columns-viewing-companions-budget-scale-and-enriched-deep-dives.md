---
id: '0063'
title: "Eliminate Analytics Bento vertical whitespace gaps via balanced 2-column stacks and explore Viewing Companions, Indie vs Blockbuster Budget Scale, and enriched Critic Calibration & World Cinema cards"
status: Accepted
created: 2026-12-22
persona: "Sam"
target_bc: "analytics"
feature: "FEAT-ANAL-63"
governing_prd: "PRD-0003"
scenarios:
  - "Analytics cards pack into two balanced vertical Bento columns on desktop without row-locked empty voids"
  - "Viewing Companions card summarizes Solo vs Crew split and rating delta and opens time-scoped companion flyouts"
  - "Indie vs Blockbuster Budget Scale, enriched Critic Calibration, and full-name World Cinema bars render interactive insights from cached metadata"
---

# US-0063 — Eliminate Analytics Bento vertical whitespace gaps via balanced 2-column stacks and explore Viewing Companions, Indie vs Blockbuster Budget Scale, and enriched Critic Calibration & World Cinema cards

## Governing PRD
- [`PRD-0003: Viewing Analytics`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Sam,
**I want** Analytics cards below the Activity Heatmap to pack into two balanced vertical Bento columns without dead row-locked whitespace gaps, alongside Viewing Companions ("Watched With"), Indie vs. Blockbuster Budget Scale, an enriched Critic Calibration card, and full-name World Cinema bars,
**So that** the Analytics dashboard feels cohesive, scannable, and insight-dense with every card interactive and zero database migrations.

## Acceptance Criteria

```gherkin
Scenario: Analytics cards pack into two balanced vertical Bento columns on desktop without row-locked empty voids
  Given a user views Analytics on a desktop viewport (>= 768px) or mobile viewport (< 768px)
  When cards below ActivityHeatmap render
  Then desktop renders two balanced vertical flex columns (1fr | 1fr) and mobile stacks into one column
  And cards sit with uniform spacing directly below the card above them without row-locked vertical black voids while preserving logical Tab order

Scenario: Viewing Companions card summarizes Solo vs Crew split and rating delta and opens time-scoped companion flyouts
  Given a user has logged watches with and without watched_with companions in the active time scope
  When Viewing Companions renders
  Then it displays the Solo vs Crew watch share split, Solo vs Crew average rating comparison, and poster-anchored Top Companions
  And clicking any companion or Solo row opens AnalyticsDrilldownDrawer scoped to that companion and active time filter (with "Open in Movies ->" for named companions)

Scenario: Indie vs Blockbuster Budget Scale, enriched Critic Calibration, and full-name World Cinema bars render interactive insights from cached metadata
  Given a user has cached TMDB budget, revenue, vote_average, and original_language metadata
  When Budget Scale, Critic Calibration, and World Cinema cards render
  Then Budget Scale displays share and average rating across Indie (<$15M), Mid-Budget ($15M-$75M), Tentpole ($75M-$150M), and Mega-Blockbuster ($150M+) tiers with Lowest-Budget Gem and Biggest Box-Office Hit poster callouts
  And Critic Calibration includes the Crowd Agreement Meter and Consensus Favorite poster callout, while World Cinema renders full language names with interactive share and rating bars
```
