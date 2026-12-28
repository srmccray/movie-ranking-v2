---
id: '0013'
title: Watchlist and Recommendations
status: Accepted
created: 2026-12-27
target_persona: Sam
component: library
---

# PRD-0013 — Watchlist and Recommendations

## Who this is for

- **Sam**: Capture movie recommendations from friends and family with who recommended them, when, tags, and notes, browse/filter/pick from unwatched films, and have them automatically mark as watched once logged.

## What the person cannot do today

- Sam has no dedicated place in Movie Ranking v2 to queue movies they haven't watched yet, track who recommended each movie (`recommended_by`), or see their watchlist automatically update when they log a watch on the `Movies` tab.

## What good looks like

1. **Inline "Add to Watchlist" Composer & `+1 Recommender` Merge**: Debounced TMDB autocomplete search (`On Watchlist` and `Watched {n}x` badges; already-watched movies guarded from Watchlist; duplicate Watchlist items open pre-filled to merge `+1 Recommender` and notes) + slide-over composer drawer capturing `recommended_at` (defaults to today), `recommended_by` person pills, `tags` slug chips, and `notes`.
2. **Derived Watched Lifecycle & Tag Carry-Over**: `is_watched` is derived strictly from `LibraryEntry` existence on `(owner_id, movie_id)` so logging a watch anywhere (`Movies` tab, mobile `+ Log`, `MovieDetailDrawer`, or Watchlist `+ Log Watch`) automatically marks the recommendation as watched (and carries Watchlist `tags` onto the new `LibraryEntry`), while deleting the only watch reverts it to unwatched.
3. **Search, Filters, Random Picker, 3 View Modes & Detail Provenance**: Debounced search, inline `Unwatched` (default) / `Watched` / `All` status chips, slide-over filter flyout (`genre_id`, `tag`, `recommended_by`, `status`), filter-aware `"Pick a Watch"` random unwatched movie picker, all 3 view modes (`Detailed Feed`, `Compact Quick-Edit List` with transactional bulk actions, `Poster Wall`), contextual mobile `+ Add` bottom-nav CTA, and `MovieDetailDrawer` unwatched inspection + recommendation provenance.
4. **Analytics Tie-In**: `Recommendations & Top Recommenders` Bento card with exact 100% Largest-Remainder `Watched` vs `Unwatched` apportionment, recommender hit rate & average `★` rating, interactive drilldown flyouts, and `Open in Watchlist →` cross-links.

## What this does not do

- Tracking already-watched movies as "rewatch watchlist" items (`Pick a Rewatch` on `Movies` already covers rewatches).
- Multi-user social feeds or external friend notifications.

## Checkable Outcomes

1. `POST /api/v1/library/watchlist` creates a Watchlist entry (`201`), merges `+1 Recommender` on duplicates (`200`), and returns `409 Conflict` if the movie is already in `library_entries`.
2. `GET /api/v1/library/watchlist` defaults to `status=unwatched`, derives `is_watched` from `library_entries`, supports search/filter/sort, and `GET /api/v1/library/watchlist/pick` returns a random matching unwatched film.
3. Logging a watch via `POST /api/v1/library/watches` automatically marks any matching Watchlist item as `is_watched=true` and carries over its `tags`; deleting the only watch reverts `is_watched=false`.
4. Watchlist UI delivers `Detailed Feed`, `Compact List` (with bulk actions), and `Poster Wall`, contextual mobile `+ Add`, `MovieDetailDrawer` provenance, and Analytics `Recommendations & Top Recommenders` drilldowns.

## Linked User Stories

- [`US-0135`: Watchlist domain persistence, catalog overlay, and CRUD API](../../user_stories/accepted/us-0135-watchlist-domain-persistence-catalog-overlay-and-crud.md)
- [`US-0136`: Filtered watchlist feed, derived watched status, random picker, and detail provenance API](../../user_stories/accepted/us-0136-filtered-watchlist-feed-derived-watched-status-picker-and-detail-provenance.md)
- [`US-0137`: Watchlist navigation, contextual mobile + Add CTA, inline composer, and detailed feed](../../user_stories/accepted/us-0137-watchlist-navigation-contextual-mobile-cta-composer-and-detailed-feed.md)
- [`US-0138`: Watchlist search, status chips, filter flyout, and Pick a Watch banner](../../user_stories/accepted/us-0138-watchlist-search-status-chips-filter-flyout-and-random-pick-banner.md)
- [`US-0139`: Watchlist compact quick-edit list, bulk action bar, poster wall, and MovieDetailDrawer provenance](../../user_stories/accepted/us-0139-watchlist-compact-quick-edit-bulk-bar-poster-wall-and-drawer-provenance.md)
- [`US-0140`: Analytics Recommendations & Top Recommenders Bento card, drilldown flyouts, and Watchlist cross-links](../../user_stories/accepted/us-0140-analytics-recommendations-and-top-recommenders-card-drilldown-and-cross-links.md)
- [`US-0141`: Watchlist Playwright E2E BDD, WCAG AA axe suite, and Diataxis documentation refresh](../../user_stories/accepted/us-0141-watchlist-playwright-e2e-bdd-wcag-axe-and-diataxis-docs.md)
- [`US-0142`: Align Watchlist toolbar ordering, sort-aware headings, stage fade, and 40px filter bar controls with Movies](../../user_stories/accepted/us-0142-align-watchlist-toolbar-ordering-stage-fade-and-filter-bar-controls.md)
- [`US-0143`: Align Watchlist Detailed Feed card hierarchy and fix clipped input focus/hover rings and accordion popovers](../../user_stories/accepted/us-0143-align-watchlist-card-enrichment-hierarchy-and-fix-input-focus-clipping.md)
- [`US-0144`: Rebuild Watchlist Compact Quick-Edit List and clean Poster Wall to match Movies](../../user_stories/accepted/us-0144-rebuild-watchlist-compact-quick-edit-list-and-clean-poster-wall.md)
- [`US-0145`: Tighten Watchlist toolbar headings and sort labels to prevent desktop wrapping](../../user_stories/accepted/us-0145-tighten-watchlist-toolbar-copy-to-prevent-desktop-wrapping.md)

## Implementing Backlog Tasks

- [`TASK-0135`: Watchlist domain aggregate, Alembic schema, catalog overlay, and CRUD API](../../backlog/complete/0135-watchlist-domain-persistence-catalog-overlay-and-crud.md)
- [`TASK-0136`: Filtered watchlist feed, derived watched status, random picker, and movie detail provenance API](../../backlog/complete/0136-filtered-watchlist-feed-derived-watched-status-picker-and-detail-provenance.md)
- [`TASK-0137`: Watchlist navigation, contextual mobile + Add CTA, inline composer, and detailed feed](../../backlog/complete/0137-watchlist-navigation-contextual-mobile-cta-composer-and-detailed-feed.md)
- [`TASK-0138`: Watchlist search, Unwatched/Watched/All status chips, filter flyout, and Pick a Watch banner](../../backlog/complete/0138-watchlist-search-status-chips-filter-flyout-and-random-pick-banner.md)
- [`TASK-0139`: Watchlist compact quick-edit list, bulk enrichment bar, poster wall, and MovieDetailDrawer provenance](../../backlog/complete/0139-watchlist-compact-quick-edit-bulk-bar-poster-wall-and-drawer-provenance.md)
- [`TASK-0140`: Analytics Recommendations & Top Recommenders Bento card, drilldown flyout, and cross-links](../../backlog/complete/0140-analytics-recommendations-and-top-recommenders-card-drilldown-and-cross-links.md)
- [`TASK-0141`: Watchlist Playwright E2E BDD, WCAG AA axe suite, and Diataxis documentation refresh](../../backlog/complete/0141-watchlist-playwright-e2e-bdd-wcag-axe-and-diataxis-docs.md)
- [`TASK-0142`: Align Watchlist toolbar ordering, sort-aware headings, stage fade, and 40px filter bar controls with Movies](../../backlog/complete/0142-align-watchlist-toolbar-ordering-stage-fade-and-filter-bar-controls.md)
- [`TASK-0143`: Align Watchlist Detailed Feed card hierarchy and fix clipped input focus/hover rings and accordion popovers](../../backlog/complete/0143-align-watchlist-card-enrichment-hierarchy-and-fix-input-focus-clipping.md)
- [`TASK-0144`: Rebuild Watchlist Compact Quick-Edit List and clean Poster Wall to match Movies](../../backlog/complete/0144-rebuild-watchlist-compact-quick-edit-list-and-clean-poster-wall.md)
- [`TASK-0145`: Tighten Watchlist toolbar headings and sort labels to prevent desktop wrapping](../../backlog/complete/0145-tighten-watchlist-toolbar-copy-to-prevent-desktop-wrapping.md)
