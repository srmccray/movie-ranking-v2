---
id: '0010'
title: Low-Friction Watch Enrichment, Tags, and Favorites
status: Accepted
created: 2026-12-21
target_persona: Sam
component: library
---

# PRD-0010 — Low-Friction Watch Enrichment, Tags, and Favorites

## Who this is for

- **Sam**: Capture optional per-watch context (`notes`, `would_not_rewatch`, `watch_format`) and per-movie curation (`is_favorite`, `tags`) without slowing down the 2-tap quick-add flow.

## What the person cannot do today

- Sam cannot record personal reflections on a viewing, mark high-craft or mediocre films as "One & Done" (`would_not_rewatch`) so they are excluded from rewatch suggestions, note where/how a film was seen (`theater`, `home`, `airplane`), or organize films with `♥` favorites and lightweight tags.

## What good looks like

1. **Zero-Friction Quick-Add Preserved**: Default quick-add remains strictly 2 taps (`1–5 ★` + `Save Watch` defaulting to today).
2. **Progressive-Disclosure Details**: A single `"+ Add details"` toggle on quick-add and inline/drawer edit on watch tiles exposes:
   - Per-watch (`WatchEvent`, `ADR-0026`): optional `notes` (`String(1000)`), `would_not_rewatch` (`Boolean`, default `false`), and `watch_format` (`theater | home | airplane`, nullable — streamlined to the three core viewing contexts).
   - Per-movie (`LibraryEntry`, `ADR-0026`): `is_favorite` (`Boolean`, default `false` — `♥` toggle) and `tags` (normalized lowercase slug chips, max 12 tags × 32 chars, e.g., `comfort-movie`, `date-night`, `halloween`).
3. **Smart Filtering & Rewatch Exclusion**: Library filters (`favorites_only`, `tag`, `exclude_would_not_rewatch`) and the Random Rewatch Picker automatically exclude `would_not_rewatch` entries by default.

## What this does not do

- Public reviews, social sharing, or altering the `1–5` numeric rating scale.

## Checkable Outcomes

1. Logging a watch via `POST /api/v1/library/watches` without optional enrichment fields succeeds with the existing payload shape.
2. `PATCH /api/v1/library/watches/{id}` persists `notes`, `would_not_rewatch`, `watch_format`, `is_favorite`, and `tags` cleanly for the authenticated `sub`.
3. `GET /api/v1/library/watches` supports `favorites_only`, `tag`, and `exclude_would_not_rewatch` filters, and `GET /api/v1/library/rewatch-pick` excludes films marked `would_not_rewatch`.

## Linked User Stories

- [`US-0030`: Enrich watches with notes, format, tags, favorites and rewatchability](../../user_stories/accepted/us-0030-enrich-watches-with-notes-format-tags-favorites-and-rewatchability.md)
- [`US-0033`: Streamline watch formats to theater, home, and airplane](../../user_stories/accepted/us-0033-streamline-watch-formats-to-theater-home-and-airplane.md)
- [`US-0045`: Start new movie logs with no stars preselected and Home as the default watch format](../../user_stories/accepted/us-0045-unselected-star-default-and-home-watch-format-on-add.md)
- [`US-0046`: Track who I watched a movie with via lightweight companion pills in add, edit, and feed views](../../user_stories/accepted/us-0046-track-watched-with-companion-pills-on-watches.md)
- [`US-0049`: Immediately reflect saved companions and tags on watch tiles and select existing people or tags via quick-tap chips and type-ahead combobox](../../user_stories/accepted/us-0049-immediate-companion-tag-save-and-reusable-pill-combobox.md)
- [`US-0056`: Select multiple watches in Compact List to batch-apply viewing format, tags, companions, or favorite status via a sticky Bulk Action Bar](../../user_stories/accepted/us-0056-multi-select-bulk-watch-editing-in-compact-list.md)
- [`US-0057`: Display tags and Watched with companion pills sorted alphabetically on Detailed Feed watch cards and detail views](../../user_stories/accepted/us-0057-alphabetical-companion-and-tag-pill-display-on-watch-cards.md)
- [`US-0058`: Represent watch formats with accessible House, Cinema Ticket, and Airplane SVG icon badges on cards/detail views and icon+text labels in pickers and charts](../../user_stories/accepted/us-0058-watch-format-svg-icon-badges-and-labeled-picker-icons.md)
- [`US-0066`: Filter the watched library by Theater, Home, or Airplane watch format using SVG icon chips and jump from Analytics Venue Format flyouts into filtered Movies](../../user_stories/accepted/us-0066-filter-watched-library-by-watch-format-with-svg-icons-and-flyout-cross-link.md)
- [`US-0079`: Preserve collapsed add-watch details, unify enrichment/delete/pill primitives, and split LibraryView and useWatchFeed](../../user_stories/accepted/us-0079-preserve-collapsed-add-watch-details-and-unify-enrichment-delete-and-pill-components.md)
- [`US-0094`: Prevent mid-keystroke date PATCH races in CompactWatchRow, align control sizing and max-date guards, surface watch notes, and show inline busy feedback](../../user_stories/accepted/us-0094-fix-compact-watch-row-date-typing-race-control-sizing-notes-preview-and-busy-guards.md)
- [`US-0103`: Prevent CompactWatchRow saving spinner and Delete confirmation from wrapping controls onto a second row](../../user_stories/accepted/us-0103-prevent-compact-watch-row-saving-spinner-and-delete-confirm-row-wrapping.md)
- [`US-0149`: Surface Watch Format, Favorite, quick companions above the fold in LogWatchModal and attribute Recommended by directly on watch log/edit](../../user_stories/accepted/us-0149-above-the-fold-watch-composer-and-direct-recommender-attribution.md)

## Implementing Backlog Tasks

- [`TASK-0025`: Low-friction watch enrichment, tags & favorites](../../backlog/complete/0025-low-friction-watch-enrichment-tags-and-favorites.md)
- [`TASK-0029`: Streamline tracked watch formats to theater, home, and airplane](../../backlog/complete/0029-streamline-watch-formats-to-theater-home-and-airplane.md)
- [`TASK-0044`: Default new watch logs to unselected star rating and Home viewing format](../../backlog/complete/0044-unselected-initial-rating-and-default-home-format-on-add.md)
- [`TASK-0045`: Per-watch 'Watched with' companion pills in add/edit UI, watch tiles, and library filters](../../backlog/complete/0045-per-watch-watched-with-companion-pills-and-filtering.md)
- [`TASK-0048`: Fix watched_with/tags immediate save reconciliation and add Pattern A tokenized pill combobox, quick-tap chips, and filter pills](../../backlog/complete/0048-immediate-companion-tag-reconciliation-and-vocabulary-pill-picker.md)
- [`TASK-0056`: Add transactional PATCH /api/v1/library/watches/bulk endpoint, Compact List row checkboxes, and sticky Bulk Action Bar](../../backlog/complete/0056-multi-select-bulk-watch-enrichment-api-and-sticky-bulk-bar.md)
- [`TASK-0057`: Sort displayed tags and Watched with companion pills alphabetically on Detailed Feed cards (and consistently across Compact List & MovieDetailDrawer)](../../backlog/complete/0057-alphabetical-sorting-for-displayed-companions-and-tags.md)
- [`TASK-0058`: Replace raw watch format text badges with accessible House/Ticket/Airplane SVG icon badges and pair icons with labels in pickers, Analytics, and Wrapped](../../backlog/complete/0058-watch-format-svg-icon-badges-and-picker-chart-icons.md)
- [`TASK-0066`: Add watch_format filtering to GET /api/v1/library/watches, SVG format filter chips in LibraryFilterModal, active filter pills, and flyout cross-linking](../../backlog/complete/0066-library-watch-format-filter-svg-filter-chips-and-flyout-cross-link.md)
- [`TASK-0079`: Fix InlineAddMoviePanel collapsed-details drop, unify enrichment/delete/pill primitives, and split LibraryView (355L) & useWatchFeed (336L)](../../backlog/complete/0079-fix-collapsed-add-watch-detail-drop-unify-enrichment-delete-pills-and-split-library-feed.md)
- [`TASK-0094`: Fix CompactWatchRow date typing race, control height, notes indicator, max-date guard, and busy feedback](../../backlog/complete/0094-fix-compact-row-date-typing-race-control-height-notes-indicator-max-date-and-busy-feedback.md)
- [`TASK-0103`: Fix CompactWatchRow saving spinner row wrap and enforce desktop single-line title truncation](../../backlog/complete/0103-fix-compact-watch-row-saving-spinner-wrap-and-enforce-desktop-nowrap-truncation.md)
- [`TASK-0149`: Above-the-fold Format/Favorite/Companions composer and direct Recommended by attribution on watch log/edit](../../backlog/complete/0149-above-the-fold-watch-composer-and-direct-recommender-attribution.md)
