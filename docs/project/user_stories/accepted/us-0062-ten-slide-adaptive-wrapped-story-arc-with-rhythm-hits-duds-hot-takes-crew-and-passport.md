---
id: '0062'
title: "Explore an expanded 10-slide adaptive Wrapped narrative with Viewing Rhythm & Marathon Day, 5-Star Hits, 1-Star Duds (with smart fallback), Critic vs Crowd Hot Takes, Movie Crew & Vibe Tags, and World Cinema Passport"
status: Accepted
created: 2026-12-22
persona: "Sam"
target_bc: "analytics"
feature: "FEAT-ANAL-62"
governing_prd: "PRD-0012"
scenarios:
  - "Wrapped expands up to 10 ordered chapters and adaptively omits chapters lacking qualifying data"
  - "5-Star Hits and 1-Star Duds chapters showcase posters, hit rate, wasted runtime, and smart 2-star/One-and-Done fallback when zero 1-star watches exist"
  - "Viewing Rhythm, Critic vs Crowd Hot Takes, Movie Crew & Vibe Tags, and World Cinema Passport render poster-backed insights from cached metadata"
  - "Exported Wrapped Summary PNG card showcases expanded 10-chapter highlights alongside the podium while preserving CORS taint-safe fallback"
---

# US-0062 — Explore an expanded 10-slide adaptive Wrapped narrative with Viewing Rhythm & Marathon Day, 5-Star Hits, 1-Star Duds (with smart fallback), Critic vs Crowd Hot Takes, Movie Crew & Vibe Tags, and World Cinema Passport

## Governing PRD
- [`PRD-0012: Year in Review (Wrapped)`](../../product/accepted/prd-0012-year-in-review-wrapped.md)

## User Story

**As a** Sam,
**I want** my Year in Review Wrapped to unfold across an expanded, adaptive 10-chapter story arc—adding Viewing Rhythm & Marathon Day, 5-Star Hits, 1-Star Duds (with a smart `2 ★` / `"One & Done"` fallback), Critic vs. Crowd Hot Takes, Movie Crew & Vibe Tags, and a World Cinema Passport—powered strictly by cached database metadata,
**So that** Wrapped celebrates both my highest highs and funniest lows in a rich, Spotify Wrapped–paced narrative without empty placeholder slides or extra TMDB calls.

## Acceptance Criteria

```gherkin
Scenario: Wrapped expands up to 10 ordered chapters and adaptively omits chapters lacking qualifying data
  Given a user views Wrapped for a year or All-Time period
  When slides_available is computed
  Then eligible chapters appear in deterministic order: opening, rhythm, genres, hits, duds, hot_takes, credits, crew, eras, podium
  And any chapter lacking qualifying data in a sparse period is omitted cleanly without empty N/A cards

Scenario: 5-Star Hits and 1-Star Duds chapters showcase posters, hit rate, wasted runtime, and smart 2-star/One-and-Done fallback when zero 1-star watches exist
  Given a period has 5-star watches or low-rated / One-and-Done watches
  When the hits and duds chapters render
  Then hits displays 5-star count, Hit Rate percentage, and non-interactive posters of 5-star films (with favorite heart badges)
  And duds displays 1-Star Duds posters with runtime hours and One-and-Done callouts when 1-star watches exist, falls back to "Tough Watches & One-and-Dones" (2-star or would_not_rewatch) when zero 1-star watches exist, and is omitted when all watches are >= 3 stars without would_not_rewatch

Scenario: Viewing Rhythm, Critic vs Crowd Hot Takes, Movie Crew & Vibe Tags, and World Cinema Passport render poster-backed insights from cached metadata
  Given a period has cached watch, rating, companion, tag, and language metadata
  When rhythm, hot_takes, crew, and eras chapters render
  Then rhythm displays signature weekday cadence, Biggest Marathon Day posters, and Longest Epic vs Quickest Sprint posters
  And hot_takes displays Critic Persona and Underrated Gem vs Spiciest Hot Take poster highlights, crew displays #1 Movie Buddy, Solo vs Crew split, and top #tags, and eras includes World Cinema language counts and non-English share with zero live TMDB calls

Scenario: Exported Wrapped Summary PNG card showcases expanded 10-chapter highlights alongside the podium while preserving CORS taint-safe fallback
  Given a user activates "Download Summary Card" on the final Wrapped slide
  When renderWrappedSummaryPng generates the 720x1280 PNG card
  Then the card surfaces 5-star Hit Rate, #1 Movie Buddy (when present), and Critic Persona / World Passport highlights alongside the stepped podium while preserving automatic typographic fallback on CORS taint
```
