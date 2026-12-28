---
id: '0016'
title: Standalone Head-to-Head Movie Ranker and Personal Leaderboard
status: Accepted
created: 2026-12-27
target_persona: Sam
component: library
---

# PRD-0016 — Standalone Head-to-Head Movie Ranker and Personal Leaderboard

## Who this is for

- **Sam**: Break ties among dozens of similarly rated (`4.5 ★`, `5 ★`) watched movies via a standalone Beli-style head-to-head duel arena launched on demand from `Movies`.
- **Quinn**: Maintain mobile bottom-nav simplicity (`4` primary tabs + contextual CTA) while giving ranking a responsive, keyboard-accessible arena and `#1..#N` leaderboard.

## What the person cannot do today

- Movies with the same star rating (`4.5 ★` or `5 ★`) have no explicit personal `#1 vs #2 vs #3` ordering.
- Daily watch logging is fast because it avoids multi-step comparison prompts, so head-to-head ranking must remain a completely separate opt-in experience.

## What good looks like

1. A pure binary-insertion / tier-seeded pairwise ranking engine uses existing `0.5–5.0` star ratings as initial priors so placing or comparing films takes minimal duels.
2. Launching `Rank` mode from `Movies` opens a dedicated **Duel Arena** (`Movie A` vs `Movie B` with posters, year, director, star rating, and `←` / `→` / `Skip` keyboard shortcuts) alongside a live `#1..#N` **Personal Leaderboard** filterable by `All-Time`, `Release Year`, or `Genre` with accessible manual reorder controls.
3. Completing or skipping duels never blocks or alters `POST /api/v1/library/watches`.

## What this does not do

- Does not force head-to-head comparisons during daily watch logging or `LogWatchModal` submission.
- Does not compute global/social rankings across other users.

## Checkable Outcomes

1. Pure head-to-head domain functions select optimal binary-search duel pairs, update persisted owner movie rank positions deterministically, and maintain `>=80%` `mutmut` kill score with Hypothesis invariants.
2. Public API endpoints return the next duel pair, record `winner > loser` or `skip`, reorder rank positions directly, and list scoped `#1..#N` leaderboards (`all`, `year`, `genre_id`).
3. Selecting `Rank` mode in `Movies` renders the side-by-side Duel Arena and `#1..#N` Leaderboard passing Playwright E2E and WCAG AA axe checks without modifying daily watch logging.

## Linked User Stories

- [`US-0157`: Maintain tier-seeded head-to-head personal movie rank ordering in pure domain logic](../../user_stories/accepted/us-0157-tier-seeded-head-to-head-ranking-domain-engine.md)
- [`US-0158`: Query optimal head-to-head duel pairs, record outcomes, and view scoped #1..#N leaderboards via API](../../user_stories/accepted/us-0158-head-to-head-duel-and-scoped-leaderboard-api.md)
- [`US-0159`: Launch standalone Duel Arena and #1..#N Ranked Leaderboard from Movies](../../user_stories/accepted/us-0159-head-to-head-duel-arena-and-ranked-leaderboard-ui.md)

## Implementing Backlog Tasks

- [`TASK-0157`: Pure tier-seeded head-to-head ranking domain engine, Alembic schema, and Hypothesis/Mutmut tests](../../backlog/complete/0157-tier-seeded-head-to-head-ranking-domain-engine.md)
- [`TASK-0158`: Head-to-head duel pair, record/skip, manual reorder, and scoped leaderboard API endpoints](../../backlog/complete/0158-head-to-head-duel-and-scoped-leaderboard-api.md)
- [`TASK-0159`: Standalone Duel Arena and #1..#N Leaderboard view mode in Movies with Playwright E2E & WCAG AA verification](../../backlog/complete/0159-head-to-head-duel-arena-and-ranked-leaderboard-ui.md)
