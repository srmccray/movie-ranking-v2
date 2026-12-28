---
id: '0002'
title: Watch Log, Ratings, and Rewatch History
status: Accepted
created: 2026-12-20
target_persona: Sam
component: library
---

# PRD-0002 — Watch Log, Ratings, and Rewatch History

## Who this is for

- **Sam**: Search TMDB, quick-add a movie as seen, rate 1-5, list, edit and delete.

## What the person cannot do today

- Logging a movie is slow and multi-step.
- No v2 library of watched movies.

## What good looks like

1. Inline first-page quick-add: debounced autocomplete search as you type (with posters & library watch badges), tap or keyboard-select, pick `1–5` gold stars and watch date (`watched_at`, defaulting to today) right above your recently watched movies, done.
2. Full rewatch history (`ADR-0025`): logging a repeat viewing appends a new `WatchEvent` without overwriting earlier watch dates or ratings; editing fixes a specific watch; deleting removes a watch or entire entry.
3. Rich TMDB movie metadata (`runtime_minutes`, `genre_ids`, `vote_average`, `vote_count`, `overview`, `tagline`, `backdrop_url`, `imdb_id`, `budget`, `revenue`, `director`, `top_cast`) pulled via `MovieMetadataPort` and cached non-destructively in `movies`.

## What this does not do

- Social, recommendations, or multi-user sharing.
- Per-watch text notes and custom tags (explicitly deferred post-MVP to `PRD-0010`).

## Checkable Outcomes

1. Typing in the home-page search input autocompletes movies with posters without clicking a search button.
2. Logging a watch persists full TMDB stats and credits (`runtime_minutes`, `director`, `top_cast`, `budget`, `revenue`, `imdb_id`) without clobbering existing non-null fields.
3. Recording a rewatch appends a second `WatchEvent` and updates the library summary rating while preserving the earlier watch date and rating.
4. List endpoint pages deterministically and works offline with a fake TMDB adapter.

## Linked User Stories

- [`US-0003`: Quick-add a movie I just watched](../../user_stories/accepted/us-0003-quick-add-a-movie-i-just-watched.md)
- [`US-0004`: Browse and manage my library](../../user_stories/accepted/us-0004-browse-and-manage-my-library.md)
- [`US-0012`: Record rewatches and watch dates](../../user_stories/accepted/us-0012-record-rewatches-and-watch-dates.md)
- [`US-0013`: Autocomplete movie search as I type](../../user_stories/accepted/us-0013-autocomplete-movie-search-as-i-type.md)
- [`US-0014`: Add movies inline on the home page](../../user_stories/accepted/us-0014-add-movies-inline-on-home-page.md)
- [`US-0015`: Persist rich TMDB movie stats and credits](../../user_stories/accepted/us-0015-persist-rich-tmdb-movie-stats-and-credits.md)
- [`US-0018`: View and edit each watch as its own feed tile](../../user_stories/accepted/us-0018-view-and-edit-each-watch-as-its-own-feed-tile.md)
- [`US-0025`: Persist selected watch feed sort order](../../user_stories/accepted/us-0025-persist-selected-watch-feed-sort-order.md)
- [`US-0026`: Infinite scroll past movies feed](../../user_stories/accepted/us-0026-infinite-scroll-past-movies-feed.md)
- [`US-0028`: Search, filter and pick a random rewatch](../../user_stories/accepted/us-0028-search-filter-and-pick-random-rewatch.md)
- [`US-0029`: Inspect rich movie detail drawer](../../user_stories/accepted/us-0029-inspect-rich-movie-detail-drawer.md)
- [`US-0075`: Decouple catalog-library boundary, retire legacy entry routes, unify write repository, and optimize feed and import queries](../../user_stories/accepted/us-0075-decouple-catalog-library-boundary-retire-legacy-entry-routes-and-optimize-library-queries.md)
- [`US-0093`: Float MovieAutocomplete and TokenPillInput dropdowns above layout flow with outside-click dismissal, keyboard selection, and non-destructive quick chips](../../user_stories/accepted/us-0093-floating-combobox-menus-with-outside-click-dismissal-and-keyboard-selection.md)
- [`US-0095`: Log a rewatch or toggle Favorite directly from MovieDetailDrawer and RewatchPickBanner without re-searching TMDB](../../user_stories/accepted/us-0095-one-tap-log-rewatch-and-favorite-toggle-in-movie-detail-drawer-and-rewatch-banner.md)
- [`US-0146`: Support 0.5 to 5.0 half-star ratings across domain, persistence, and library API](../../user_stories/accepted/us-0146-half-star-rating-domain-schema-and-api.md)
- [`US-0147`: Rate and display movies in 0.5-star increments across LogWatchModal, cards, compact rows, and drawer](../../user_stories/accepted/us-0147-interactive-half-star-rating-control-and-display-parity.md)

## Implementing Backlog Tasks

- [`TASK-0007`: Catalog port & WatchEvent library backend slice](../../backlog/complete/0007-catalog-and-watch-event-library-slice.md)
- [`TASK-0010`: React + TypeScript + Vite web frontend & OpenAPI codegen](../../backlog/complete/0010-react-vite-web-frontend-and-openapi-types.md)
- [`TASK-0012`: Rich TMDB metadata & live-enriched v1 migration](../../backlog/complete/0012-rich-tmdb-metadata-and-v1-live-migration.md)
- [`TASK-0013`: Inline home composer, debounced autocomplete & visual poster cards](../../backlog/complete/0013-inline-home-composer-autocomplete-and-poster-cards.md)
- [`TASK-0015`: Per-watch inline-editable feed tiles & activity heatmap](../../backlog/complete/0015-per-watch-editable-tiles-and-activity-heatmap.md)
- [`TASK-0020`: Fix watch feed sort flash and reset race](../../backlog/complete/0020-fix-watch-feed-sort-reset-race.md)
- [`TASK-0021`: Infinite scroll past movies feed](../../backlog/complete/0021-infinite-scroll-watch-feed.md)
- [`TASK-0023`: Watched-library search, smart filters & random rewatch picker](../../backlog/complete/0023-watched-library-search-filters-and-rewatch-picker.md)
- [`TASK-0024`: Rich movie detail drawer and chronological watch sheet](../../backlog/complete/0024-rich-movie-detail-drawer.md)
- [`TASK-0075`: Decouple catalog->library reverse import, retire legacy entry routes, unify Library write repository, and optimize feed/import queries](../../backlog/complete/0075-decouple-catalog-library-retire-legacy-entry-routes-and-optimize-feed-import-queries.md)
- [`TASK-0093`: Float MovieAutocomplete and TokenPillInput menus with outside-click dismissal and keyboard selection](../../backlog/complete/0093-float-autocomplete-and-token-combobox-menus-with-outside-click-dismissal-and-keyboard-selection.md)
- [`TASK-0095`: Add one-tap Log Rewatch and interactive Favorite toggle to MovieDetailDrawer and RewatchPickBanner](../../backlog/complete/0095-add-one-tap-log-rewatch-and-favorite-toggle-to-movie-detail-drawer-and-rewatch-banner.md)
- [`TASK-0146`: Half-star rating (0.5–5.0) domain, Alembic migration, and library API](../../backlog/proposed/0146-half-star-rating-domain-schema-and-api.md)
- [`TASK-0147`: Interactive half-star StarRating control and 0.5–5.0 display formatting parity](../../backlog/proposed/0147-interactive-half-star-rating-control-and-display-parity.md)
