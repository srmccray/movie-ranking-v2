---
id: '0003'
title: Viewing Analytics
status: Accepted
created: 2026-12-20
target_persona: Sam
component: analytics
---

# PRD-0003 — Viewing Analytics

## Who this is for

- **Sam**: Activity over time, genre breakdown, stats and rating distribution.

## What the person cannot do today

- Cannot see patterns in what has been watched.

## What good looks like

1. Activity timeline computed from `WatchEvent.watched_at` (capturing rewatches accurately).
2. Rewatch counts alongside unique films watched, genre breakdown, summary stats, and `1–5` rating distribution.
3. Legible, scannable visuals (`PRD-0009`).

## What this does not do

- Recommendations or social comparison.

## Checkable Outcomes

1. Analytics endpoints return correct aggregates (including rewatch counts and `watched_at` timeline buckets) for a seeded library.
2. Empty library returns well-formed zero results.
3. Analytics respond within an agreed latency budget on the full migrated dataset.

## Linked User Stories

- [`US-0005`: Explore my viewing analytics](../../user_stories/accepted/us-0005-explore-my-viewing-analytics.md)
- [`US-0019`: View GitHub-style rolling-year activity heatmap](../../user_stories/accepted/us-0019-view-github-style-rolling-year-activity-heatmap.md)
- [`US-0027`: View genre spiderweb radar breakdown](../../user_stories/accepted/us-0027-view-genre-spiderweb-radar-breakdown.md)
- [`US-0043`: Explore time-scoped Bento viewing analytics, cinema deep dives, and dynamic year rollover](../../user_stories/accepted/us-0043-explore-rich-time-scoped-bento-cinema-analytics.md)
- [`US-0048`: Render an accurate 1-5 star rating bell curve with visible non-mode buckets, baseline histogram bars, and smooth curve silhouette](../../user_stories/accepted/us-0048-accurate-rating-bell-curve-histogram-and-curve-overlay.md)
- [`US-0051`: Render the 6-tile Analytics Hero KPI strip in balanced 6x1, 3x2, and 2x3 divisor rows without orphan card wrapping](../../user_stories/accepted/us-0051-balanced-even-divisor-analytics-kpi-grid.md)
- [`US-0052`: Inspect matching watched films in place via a time-scoped slide-over flyout when clicking genres, directors, cast, release decades, or top tags in Analytics](../../user_stories/accepted/us-0052-analytics-drilldown-flyout-for-genres-people-decades-and-tags.md)
- [`US-0053`: Distinguish the Rating Bell Curve overlay with softened translucent bars, a Cinema Gold dual-stroke halo curve, peak vertex dots, and exact bar-top alignment](../../user_stories/accepted/us-0053-high-contrast-gold-halo-rating-bell-curve-and-exact-peak-alignment.md)
- [`US-0054`: Inspect matching watched films via the unified slide-over flyout across Activity Heatmap days, Rating Bell Curve buckets, 12-Month Pace, Weekday Cadence, Venue Formats, Runtime buckets, and World Cinema languages](../../user_stories/accepted/us-0054-comprehensive-analytics-flyouts-for-activity-rhythm-ratings-formats-runtime-and-languages.md)
- [`US-0063`: Eliminate Analytics Bento vertical whitespace gaps via balanced 2-column stacks and explore Viewing Companions, Indie vs Blockbuster Budget Scale, and enriched Critic Calibration & World Cinema cards](../../user_stories/accepted/us-0063-gap-free-analytics-bento-columns-viewing-companions-budget-scale-and-enriched-deep-dives.md)
- [`US-0071`: Align Analytics horizontal bar rows with non-overlapping grid label tracks across Indie vs. Blockbuster, World Cinema, Venue Formats, and Runtime](../../user_stories/accepted/us-0071-fix-analytics-bar-row-label-overlap-across-budget-tiers-languages-and-formats.md)
- [`US-0076`: Unify Analytics watch-sample projection, single SQL loader, shared dimension calculators, and retire legacy endpoints](../../user_stories/accepted/us-0076-unify-analytics-watch-sample-loader-shared-dimension-calculators-and-retire-legacy-endpoints.md)
- [`US-0100`: Reflect active time scope in ActivityHeatmap, enable Director and Cast Open in Movies cross-links, reset scroll on tab change, and surface watch-feed load errors](../../user_stories/accepted/us-0100-fix-analytics-scope-labels-people-cross-links-tab-scroll-reset-and-feed-error-recovery.md)
- [`US-0106`: Preserve GenreRadarChart label centering on press so clicks reliably open the genre drilldown flyout](../../user_stories/accepted/us-0106-preserve-genre-radar-label-centering-on-press-so-clicks-open-drilldown-flyout.md)
- [`US-0127`: Fix Genre Breakdown bar-track column alignment and Science Fiction radar vertex positioning](../../user_stories/accepted/us-0127-fix-genre-breakdown-bar-alignment-and-radar-vertex-labels.md)
- [`US-0128`: Add interactive With Crew drilldown flyout and Viewing Companions split-pill visual parity](../../user_stories/accepted/us-0128-add-interactive-with-crew-drilldown-flyout-and-pill-parity.md)
- [`US-0129`: Add interactive Analytics Hero KPI flyouts for Watches, Watch Time, and Avg Rating](../../user_stories/accepted/us-0129-add-hero-kpi-flyouts-for-watches-watch-time-and-avg-rating.md)
- [`US-0130`: Add interactive Analytics Hero KPI flyouts for Rewatch Rate, Best Streak, and Favorites](../../user_stories/accepted/us-0130-add-hero-kpi-flyouts-for-rewatches-best-streak-and-favorites.md)
- [`US-0131`: Enforce exact 100% Largest-Remainder percentage apportionment across Analytics and Wrapped breakdowns](../../user_stories/accepted/us-0131-enforce-exact-100-percent-largest-remainder-apportionment.md)
- [`US-0148`: Render 10-bucket half-star Rating Bell Curve, drilldowns, and Wrapped dud/hot-take metrics](../../user_stories/accepted/us-0148-half-star-analytics-bell-curve-and-wrapped-adaptation.md)

## Implementing Backlog Tasks

- [`TASK-0008`: Viewing analytics backend slice](../../backlog/complete/0008-analytics-and-prime-csv-import-slice.md)
- [`TASK-0010`: React + TypeScript + Vite web frontend & OpenAPI codegen](../../backlog/complete/0010-react-vite-web-frontend-and-openapi-types.md)
- [`TASK-0015`: Per-watch inline-editable feed tiles & activity heatmap](../../backlog/complete/0015-per-watch-editable-tiles-and-activity-heatmap.md)
- [`TASK-0022`: Zero-dependency polar SVG genre spiderweb radar chart](../../backlog/complete/0022-genre-spiderweb-radar-chart.md)
- [`TASK-0040`: Time-scoped analytics dashboard backend aggregator and dynamic year rollover](../../backlog/complete/0040-time-scoped-analytics-dashboard-aggregator-and-dynamic-year-rollover.md)
- [`TASK-0041`: Analytics Bento layout, time-scope bar, viewing rhythm, integrated radar & rating bell curve](../../backlog/complete/0041-analytics-bento-hero-time-filter-viewing-rhythm-and-bell-curve.md)
- [`TASK-0042`: Analytics cinema deep-dive cards (decades, hot takes, poster auteurs, formats) & drawer cross-links](../../backlog/complete/0042-analytics-cinema-deep-dives-decades-auteurs-calibration-and-cross-links.md)
- [`TASK-0047`: Fix Rating Bell Curve invisible non-mode bars (--accent-hover bug), redesign baseline histogram + SVG curve overlay, and guard CSS var() tokens](../../backlog/complete/0047-fix-rating-bell-curve-css-token-bug-and-curve-visualization.md)
- [`TASK-0050`: Fix Analytics 6-KPI strip 5+1 orphan wrap with explicit 6x1 -> 3x2 -> 2x3 even-divisor responsive breakpoints](../../backlog/complete/0050-balanced-even-divisor-analytics-kpi-grid.md)
- [`TASK-0051`: Add time-scoped Analytics drill-down slide-over flyout for genres, directors, cast, decades, and tags with in-drawer movie push/pop](../../backlog/complete/0051-time-scoped-analytics-drilldown-flyout-and-in-drawer-movie-navigation.md)
- [`TASK-0052`: Harden analytics drill-down and library vocabulary property tests to exceed 80% mutmut threshold](../../backlog/complete/0052-harden-analytics-drilldown-and-vocabulary-mutation-tests.md)
- [`TASK-0053`: Improve Rating Bell Curve line distinction with Option A translucent glass bars, Cinema Gold (--star-gold) dual-stroke halo curve, circular peak dots, and exact 1:1 bar-top alignment](../../backlog/complete/0053-high-contrast-gold-halo-bell-curve-translucent-bars-and-peak-alignment.md)
- [`TASK-0054`: Expand Analytics drill-down flyout to Activity Heatmap days, Rating Bell Curve buckets, 12-Month Pace, Weekday Cadence, Venue Formats, Runtime buckets, and World Cinema languages](../../backlog/complete/0054-expand-analytics-drilldown-flyouts-across-activity-rhythm-ratings-formats-runtime-and-languages.md)
- [`TASK-0063`: Eliminate Analytics Bento grid gaps with 2-column vertical stacks and add Viewing Companions, Indie vs Blockbuster Budget Scale, and enriched Critic Calibration & World Cinema cards](../../backlog/complete/0063-gap-free-bento-columns-viewing-companions-budget-scale-and-enriched-analytics-cards.md)
- [`TASK-0071`: Fix Analytics horizontal bar label overlap via --bar-label-col grid track sizing and stacked Indie vs. Blockbuster tier labels](../../backlog/complete/0071-fix-analytics-horizontal-bar-label-grid-overlap-across-budget-tiers-and-deep-dives.md)
- [`TASK-0072`: Re-tune 3-tier motion pacing (340ms full-slide flyouts, 450ms-540ms chart/KPI morphs) and add initial-load Analytics chart-draw & card stagger choreography](../../backlog/complete/0072-retune-three-tier-motion-pacing-and-add-analytics-chart-draw-choreography.md)
- [`TASK-0076`: Unify Analytics watch-sample projection, single SQL loader, shared calculators, declarative DTOs, and retire legacy analytics routes](../../backlog/complete/0076-unify-analytics-watch-sample-loader-retire-legacy-analytics-routes-and-declarative-dtos.md)
- [`TASK-0100`: Fix ActivityHeatmap scope copy, People drilldown cross-links, tab scroll reset, and watch-feed error recovery](../../backlog/complete/0100-fix-analytics-heatmap-scope-copy-people-cross-links-tab-scroll-reset-and-feed-error-state.md)
- [`TASK-0106`: Fix GenreRadarChart label active transform jump and scope global button press scaling](../../backlog/complete/0106-fix-genre-radar-label-active-transform-jump-and-scope-button-press-scaling.md)
- [`TASK-0127`: Fix Genre Breakdown bar-track column alignment and Science Fiction radar vertex positioning](../../backlog/complete/0127-fix-genre-breakdown-bar-alignment-and-radar-vertex-labels.md)
- [`TASK-0128`: Add interactive With Crew drilldown flyout and Viewing Companions split-pill visual parity](../../backlog/complete/0128-add-interactive-with-crew-drilldown-flyout-and-pill-parity.md)
- [`TASK-0129`: Add interactive Analytics Hero KPI flyouts for Watches, Watch Time, and Avg Rating](../../backlog/complete/0129-add-hero-kpi-flyouts-for-watches-watch-time-and-avg-rating.md)
- [`TASK-0130`: Add interactive Analytics Hero KPI flyouts for Rewatch Rate, Best Streak, and Favorites](../../backlog/complete/0130-add-hero-kpi-flyouts-for-rewatches-best-streak-and-favorites.md)
- [`TASK-0131`: Enforce exact 100% Largest-Remainder percentage apportionment across Analytics and Wrapped breakdowns](../../backlog/complete/0131-enforce-exact-100-percent-largest-remainder-apportionment.md)
- [`TASK-0140`: Analytics Recommendations & Top Recommenders Bento card, drilldown flyout, and cross-links](../../backlog/complete/0140-analytics-recommendations-and-top-recommenders-card-drilldown-and-cross-links.md)
- [`TASK-0148`: Upgrade Analytics 10-bucket half-star Bell Curve, Calibration, drilldowns, and Wrapped](../../backlog/complete/0148-half-star-analytics-bell-curve-and-wrapped-adaptation.md)
