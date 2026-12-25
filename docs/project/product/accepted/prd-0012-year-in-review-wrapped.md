---
id: '0012'
title: Year in Review (Wrapped)
status: Accepted
created: 2026-12-21
target_persona: Sam
component: analytics
---

# PRD-0012 — Year in Review (Wrapped)

## Who this is for

- **Sam**: An end-of-year Spotify Wrapped–inspired interactive retrospective celebrating a year (or all-time) of movie watching.

## What the person cannot do today

- Sam has rolling-year heatmaps and totals, but no narrative, celebratory year-by-year retrospective highlighting hours watched, top directors/cast, genre aura, era span, or a shareable summary card.

## What good looks like

1. **Zero-Extra-Scraping Backend Aggregator**: `GET /api/v1/analytics/wrapped` (defaulting to the latest calendar year with logged watches, supporting `?year=YYYY`, `?scope=all`, and returning `available_years`) computed purely from `watch_events`, `library_entries`, and cached `movies` metadata (`0` live TMDB calls).
2. **Adaptive Sparse-Year Resilience**: Years with only `1–3` logged watches omit or collapse low-sample superlative slides gracefully rather than rendering empty `"N/A"` cards.
3. **Spotify Wrapped–Style `9:16` Story-Card Deck**: Segmented top progress bar, tap/swipe/arrow-key (`←`/`→`) navigation, and `prefers-reduced-motion` compliance covering:
   - **Opening Reel**: Total films, rewatches, hours watched, busiest month, and longest streak.
   - **Genre Aura**: Mini spiderweb silhouette + deterministic **Cinephile Archetype** title.
   - **Auteur & Cast Power**: Top directors and most-watched actors (`top_cast`).
   - **Time Traveler & Superlatives**: Oldest vs. newest release year span, Biggest Blockbuster vs. Hidden Gem, and Watch Format split (`theater`, `home`, `airplane`).
   - **Hall of Fame & Taint-Safe Share Card**: 5-Star / `♥` Favorites poster podium + 1-tap local HTML5 `<canvas>` PNG summary card download (`crossOrigin="anonymous"` poster preloading with automatic stylized typographic/gradient fallback so `toBlob()`/`toDataURL()` never fails with a CORS `SecurityError`, `ADR-0026`).

## What this does not do

- Server-side image rendering, public profile URLs, or live TMDB API calls during Wrapped generation.

## Checkable Outcomes

1. `GET /api/v1/analytics/wrapped` defaults to the latest active year, returns accurate deterministic aggregates, and handles empty or sparse (`1–3` watches) years gracefully.
2. Story-card deck navigates cleanly via click/tap and keyboard arrows and respects `prefers-reduced-motion`.
3. Activating `"Download Summary Card"` exports a PNG image locally via `<canvas>` without network rendering calls or CORS taint `SecurityError`s.

## Linked User Stories

- [`US-0032`: Explore Spotify Wrapped-style year in review](../../user_stories/accepted/us-0032-explore-spotify-wrapped-style-year-in-review.md)
- [`US-0038`: Explore and deliver expressive Spotify Wrapped-inspired visual storytelling and layout](../../user_stories/accepted/us-0038-deliver-expressive-spotify-wrapped-visual-storytelling.md)
- [`US-0050`: Experience Wrapped as a borderless full-viewport chapter stage with true stepped podium elevation, terminal Replay navigation, and clear disabled button styling](../../user_stories/accepted/us-0050-borderless-full-viewport-wrapped-chapter-stage-and-terminal-nav.md)
- [`US-0059`: Enrich Wrapped Slides 1–4 with non-interactive movie poster bookends, period mosaics, deduplicated genre thumbnails, fanned filmography stacks, and superlative spotlight cards](../../user_stories/accepted/us-0059-poster-rich-wrapped-chapter-storytelling-across-opening-genres-credits-and-eras.md)
- [`US-0061`: Experience Wrapped with 4-beat chapter choreography, count-up hero numbers, sequential podium reveals, and an accessible adaptive auto-advance story timer](../../user_stories/accepted/us-0061-wrapped-4-beat-chapter-choreography-and-adaptive-auto-advance-story-timer.md)
- [`US-0062`: Explore an expanded 10-slide adaptive Wrapped narrative with Viewing Rhythm & Marathon Day, 5-Star Hits, 1-Star Duds (with smart fallback), Critic vs Crowd Hot Takes, Movie Crew & Vibe Tags, and World Cinema Passport](../../user_stories/accepted/us-0062-ten-slide-adaptive-wrapped-story-arc-with-rhythm-hits-duds-hot-takes-crew-and-passport.md)
- [`US-0067`: Keep the active Wrapped progress bar segment visually distinct during forward/backward navigation and decouple tab-visibility freeze from manual pause](../../user_stories/accepted/us-0067-fix-wrapped-story-progress-tracker-three-state-active-segment-and-tab-freeze.md)
- [`US-0068`: Scale and balance all 10 Wrapped chapters with viewport-locked vertical centering, editorial poster sizing, hybrid centered showcase layouts, and active chapter atmospheres](../../user_stories/accepted/us-0068-wrapped-hybrid-editorial-stage-proportional-poster-scaling-and-viewport-fit.md)
- [`US-0080`: Generalize Analytics and Wrapped shared visual primitives and deduplicate SVG and rAF animation math](../../user_stories/accepted/us-0080-generalize-analytics-and-wrapped-shared-visual-primitives-and-svg-animation-math.md)
- [`US-0098`: Unblock Wrapped left/right edge-tap navigation on mobile viewports and eliminate 100vw scrollbar horizontal shift](../../user_stories/accepted/us-0098-fix-wrapped-mobile-edge-tap-zone-stacking-and-full-bleed-scrollbar-alignment.md)
- [`US-0107`: Anchor Wrapped and Analytics card positions with clean opacity fades and data-only motion](../../user_stories/accepted/us-0107-anchor-wrapped-and-analytics-card-positions-with-cross-fade-and-data-only-motion.md)
- [`US-0121`: Animate Wrapped Viewing Rhythm weekday bars sequentially with synced count reveals](../../user_stories/accepted/us-0121-animate-wrapped-viewing-rhythm-bars-sequentially.md)
- [`US-0122`: Enlarge Wrapped Genre Aura poster triptych fanout and slow down genre rank-list cascade](../../user_stories/accepted/us-0122-enlarge-wrapped-genre-aura-triptych-fanout-and-slow-rank-cascade.md)
- [`US-0123`: Add bespoke Wrapped showcase choreography for 5-Star Hits, Rough Cuts, and Contrarian chapters](../../user_stories/accepted/us-0123-add-wrapped-hits-duds-and-contrarian-showcase-choreography.md)
- [`US-0125`: Add Wrapped Auteurs marquee fanfare and Crew split-meter, co-pilot spotlight, and solo tag layout](../../user_stories/accepted/us-0125-add-wrapped-credits-marquee-fanfare-and-crew-split-meter.md)
- [`US-0126`: Upgrade Wrapped Eras chrono-timeline and World Passport stamps and add Hall of Fame podium countdown finale](../../user_stories/accepted/us-0126-upgrade-wrapped-eras-timeline-passport-and-podium-finale.md)

## Implementing Backlog Tasks

- [`TASK-0027`: Wrapped year-in-review backend aggregator & API](../../backlog/complete/0027-wrapped-year-in-review-backend-aggregator-and-api.md)
- [`TASK-0028`: Spotify Wrapped story deck UI & taint-safe canvas share card](../../backlog/complete/0028-spotify-wrapped-story-deck-ui-and-canvas-share-card.md)
- [`TASK-0034`: Wrapped visual design & storytelling research spike (options exploration)](../../backlog/complete/0034-wrapped-visual-design-and-storytelling-research-spike.md)
- [`TASK-0035`: Wrapped kinetic story-stage visual & share-card overhaul](../../backlog/complete/0035-wrapped-kinetic-story-stage-visual-and-share-card-overhaul.md)
- [`TASK-0049`: Redesign Wrapped as a borderless full-viewport chapter stage, replace final-slide Next with Replay, fix podium pedestal height, and style .btn:disabled](../../backlog/complete/0049-borderless-full-viewport-wrapped-stage-podium-pedestal-and-disabled-buttons.md)
- [`TASK-0059`: Add poster storytelling across Wrapped Slides 1–4 (First/Latest bookends & mosaic, genre poster fan & row thumbnails, director/cast filmography posters, and Era/Superlative poster cards)](../../backlog/complete/0059-poster-rich-wrapped-chapters-opening-genres-credits-and-eras.md)
- [`TASK-0061`: Add Wrapped 4-beat chapter choreography (backdrop drift, hero count-up, fanning posters, #3->#2->#1 podium rise) and WCAG 2.2.2 adaptive auto-advance story timer](../../backlog/complete/0061-wrapped-4-beat-choreography-and-adaptive-auto-advance-story-timer.md)
- [`TASK-0062`: Expand Wrapped to a 10-slide adaptive story deck adding Viewing Rhythm, 5-Star Hits, 1-Star Duds (with 2-star/One-and-Done fallback), Critic Hot Takes, Movie Crew & Tags, and World Passport](../../backlog/complete/0062-expand-wrapped-to-ten-adaptive-chapters-rhythm-hits-duds-hot-takes-crew-and-passport.md)
- [`TASK-0067`: Fix Wrapped story progress tracker off-by-one active segment fill, stale slideKey flash, and destructive visibilitychange pause](../../backlog/complete/0067-fix-wrapped-progress-tracker-active-segment-fill-and-tab-visibility-pause.md)
- [`TASK-0068`: Overhaul Wrapped 10-slide stage proportions, viewport-fit centering, hybrid showcase layouts, enlarged poster/typography scale, and chapter atmospheres](../../backlog/complete/0068-overhaul-wrapped-stage-proportions-hybrid-showcase-layouts-and-poster-sizing.md)
- [`TASK-0080`: Generalize Analytics & Wrapped UI primitives (<AnalyticsBarRow>, <PosterCalloutButton>, <WrappedMovieSpotlight>) and deduplicate SVG/rAF math](../../backlog/complete/0080-extract-analytics-bar-row-poster-callout-wrapped-spotlights-and-unify-svg-raf-math.md)
- [`TASK-0098`: Fix Wrapped mobile edge-tap zone z-index stacking and eliminate 100vw scrollbar horizontal shift](../../backlog/complete/0098-fix-wrapped-mobile-edge-tap-zone-z-index-stacking-and-eliminate-100vw-scrollbar-shift.md)
- [`TASK-0107`: Remove vertical scoot from Wrapped and Analytics entrances in favor of anchored opacity fades](../../backlog/complete/0107-remove-vertical-scoot-from-wrapped-and-analytics-entrances-in-favor-of-anchored-fades.md)
- [`TASK-0121`: Animate Wrapped Viewing Rhythm weekday bars sequentially with synced count reveals](../../backlog/proposed/0121-animate-wrapped-viewing-rhythm-bars-sequentially.md)
- [`TASK-0122`: Enlarge Wrapped Genre Aura poster triptych fanout and slow down genre rank-list cascade](../../backlog/proposed/0122-enlarge-wrapped-genre-aura-triptych-fanout-and-slow-rank-cascade.md)
- [`TASK-0123`: Add bespoke Wrapped showcase choreography for 5-Star Hits, Rough Cuts, and Contrarian chapters](../../backlog/proposed/0123-add-wrapped-hits-duds-and-contrarian-showcase-choreography.md)
- [`TASK-0125`: Add Wrapped Auteurs marquee fanfare and Crew split-meter, co-pilot spotlight, and solo tag layout](../../backlog/proposed/0125-add-wrapped-credits-marquee-fanfare-and-crew-split-meter.md)
- [`TASK-0126`: Upgrade Wrapped Eras chrono-timeline and World Passport stamps and add Hall of Fame podium countdown finale](../../backlog/proposed/0126-upgrade-wrapped-eras-timeline-passport-and-podium-finale.md)
