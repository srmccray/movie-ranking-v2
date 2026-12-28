---
id: '0014'
title: Rich Post-Watch Context, Standout Craft Chips, and Undated Historical Backfill
status: Accepted
created: 2026-12-27
target_persona: Sam
component: library
---

# PRD-0014 — Rich Post-Watch Context, Standout Craft Chips, and Undated Historical Backfill

## Who this is for

- **Sam**: Capture streaming/theater platform sub-context, 1-tap craft/vibe standout aspects, and undated past-movie backfills without polluting daily streaks or yearly timelines.
- **Quinn**: Inline watch-row editing inside `MovieDetailDrawer`, clickable credit/pill filters, and clutter-free 1-tap chip palettes.

## What the person cannot do today

- `watch_format` only distinguishes `Home`, `Theater`, and `Airplane` with no platform or screening format (`Netflix`, `Max`, `Criterion`, `4K Disc`, `IMAX`, `Dolby`).
- Capturing what stood out about a movie requires typing free-text notes at the end of a viewing.
- Backfilling an older movie seen years ago forces a fake `YYYY-MM-DD` date that distorts `ActivityHeatmap`, streaks, weekday cadence, and annual `Wrapped`.
- `Watch History` rows and credit/person pills inside `MovieDetailDrawer` are static and read-only.

## What good looks like

1. Each `WatchEvent` optionally records `watch_platform` (with contextual starter + personal vocabulary suggestions), up to 8 curated `standout_aspects` chips, and `has_exact_date: bool` (`Seen previously`).
2. `has_exact_date=False` watches appear in All-Time library totals, genre/people/rating/platform/aspect stats, while excluding themselves from `ActivityHeatmap`, streaks, monthly/weekday pace, and calendar-year `Wrapped`.
3. `MovieDetailDrawer` supports inline editing/deleting of individual watch rows and clickable Director, Cast, Genre, `#tag`, Companion, and Recommender pills that filter `Movies` or `Watchlist`.

## What this does not do

- Does not couple Head-to-Head pairwise ranking into daily watch logging (`PRD-0016`).
- Does not support custom user-invented standout aspect slugs outside the curated 8-chip palette.

## Checkable Outcomes

1. `POST /api/v1/library/watches` and `PATCH /api/v1/library/watches/{watch_id}` persist `watch_platform`, validated `standout_aspects` from the 8 curated slugs, and `has_exact_date`, and reject invalid aspect slugs with HTTP `422`.
2. `GET /api/v1/library/watches` supports filtering by `watch_platform`, `standout_aspect`, and `has_exact_date`, and `GET /api/v1/library/vocabulary` returns platform usage counts.
3. Analytics excludes `has_exact_date=False` watches from `activity_days`, `current_streak_days`, `longest_streak_days`, `monthly_pace`, `weekday_cadence`, and calendar-year `Wrapped` while including them in All-Time rating/genre/platform/aspect breakdowns.
4. UI exposes platform/aspect chips, the undated toggle, in-drawer watch editing, clickable credit pills, and Platforms & Standout Craft Bento drilldowns passing Playwright E2E and WCAG AA axe checks.

## Linked User Stories

- [`US-0150`: Persist watch platform, standout craft aspects, and undated backfill flag via API](../../user_stories/accepted/us-0150-watch-platform-standout-aspects-and-undated-backfill-api.md)
- [`US-0151`: Capture platform chips, 8-chip standout palette, and undated backfill toggle across composer and feed UI](../../user_stories/accepted/us-0151-platform-chips-standout-craft-palette-and-undated-toggle-ui.md)
- [`US-0152`: Edit individual watches in MovieDetailDrawer and deep-link credit and person pills to filtered views](../../user_stories/accepted/us-0152-in-drawer-watch-history-editing-and-clickable-deep-link-pills.md)
- [`US-0153`: Exclude undated backfills from streaks and cadence while adding Platforms and Standout Craft Analytics](../../user_stories/accepted/us-0153-undated-rhythm-exclusion-and-platforms-standout-craft-analytics.md)

## Implementing Backlog Tasks

- [`TASK-0150`: Rich post-watch domain, Alembic schema, vocabulary, and filter API](../../backlog/proposed/0150-watch-platform-standout-aspects-and-undated-backfill-api.md)
- [`TASK-0151`: Platform chips, 8-chip standout palette, and undated toggle across Watch composer, cards, compact rows, and filters](../../backlog/proposed/0151-platform-chips-standout-craft-palette-and-undated-toggle-ui.md)
- [`TASK-0152`: In-drawer per-watch editing and clickable Director, Cast, Genre, Tag, Companion, and Recommender pills](../../backlog/proposed/0152-in-drawer-watch-history-editing-and-clickable-deep-link-pills.md)
- [`TASK-0153`: Exclude undated backfills from rhythm/Wrapped and add Platforms & Standout Craft Analytics cards and drilldowns](../../backlog/proposed/0153-undated-rhythm-exclusion-and-platforms-standout-craft-analytics.md)
