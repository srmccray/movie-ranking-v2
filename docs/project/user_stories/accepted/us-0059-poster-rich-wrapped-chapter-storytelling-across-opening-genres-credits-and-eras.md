---
id: '0059'
title: "Enrich Wrapped Slides 1–4 with non-interactive movie poster bookends, period mosaics, deduplicated genre thumbnails, fanned filmography stacks, and superlative spotlight cards"
status: Accepted
created: 2026-12-22
persona: "Quinn"
target_bc: "analytics"
feature: "FEAT-ANAL-59"
governing_prd: "PRD-0012"
scenarios:
  - "Opening chapter renders First Watch vs Latest Watch bookend posters and a distinct period poster mosaic"
  - "Genres chapter renders a 3-poster fan for the #1 genre and deduplicated representative poster thumbnails per ranked genre row"
  - "Credits and Eras chapters render fanned director filmography stacks, poster-backed cast cards, Oldest/Newest bookend posters, and Blockbuster/Hidden Gem poster spotlight cards"
  - "Wrapped chapter posters remain purely visual without opening MovieDetailDrawer on click"
---

# US-0059 — Enrich Wrapped Slides 1–4 with non-interactive movie poster bookends, period mosaics, deduplicated genre thumbnails, fanned filmography stacks, and superlative spotlight cards

## Governing PRD
- [`PRD-0012: Year in Review (Wrapped)`](../../product/accepted/prd-0012-year-in-review-wrapped.md)

## User Story

**As a** Quinn,
**I want** Wrapped Slides 1–4 (`opening`, `genres`, `credits`, and `eras`) to showcase movie poster bookends, period mosaics, deduplicated genre thumbnails, fanned director/cast filmography stacks, and superlative spotlight cards derived from cached TMDB metadata,
**So that** every chapter feels visual, personal, and editorial—not just the final podium—while keeping slide navigation effortless and purely non-interactive.

## Acceptance Criteria

```gherkin
Scenario: Opening chapter renders First Watch vs Latest Watch bookend posters and a distinct period poster mosaic
  Given a user views Wrapped with multiple logged watches in the selected period
  When Slide 1 ("opening") renders
  Then it displays First Watch and Latest Watch 2:3 bookend posters with watch dates and titles (collapsing cleanly to a single spotlight when total_watches == 1)
  And it displays a period poster mosaic strip of up to 8 distinct watched films

Scenario: Genres chapter renders a 3-poster fan for the #1 genre and deduplicated representative poster thumbnails per ranked genre row
  Given a user views Wrapped with ranked genres in the selected period
  When Slide 2 ("genres") renders
  Then it displays a fanned triptych of up to 3 top-rated distinct posters for the #1 genre alongside the archetype and radar polygon
  And each #1–#6 genre row displays a representative 2:3 poster thumbnail ("Led by <Film>") using greedy cross-row deduplication

Scenario: Credits and Eras chapters render fanned director filmography stacks, poster-backed cast cards, Oldest/Newest bookend posters, and Blockbuster/Hidden Gem poster spotlight cards
  Given a user views Wrapped with directors, cast, era span, and highlights
  When Slide 3 ("credits") and Slide 4 ("eras") render
  Then Slide 3 displays overlapping 1–3 mini-poster stacks for Top Directors and poster-backed cards for Most Watched Cast
  And Slide 4 displays Oldest vs Newest release bookend posters alongside poster spotlight cards for Biggest Blockbuster and Hidden Gem

Scenario: Wrapped chapter posters remain purely visual without opening MovieDetailDrawer on click
  Given a user views any poster on Wrapped Slides 1–4
  When the user clicks or taps a featured movie poster
  Then MovieDetailDrawer does not open and Wrapped story navigation remains unobstructed with zero live TMDB API calls
```
