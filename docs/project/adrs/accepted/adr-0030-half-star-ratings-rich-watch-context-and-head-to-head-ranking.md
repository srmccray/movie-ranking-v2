---
id: ADR-0030
title: "Half-Star Ratings (0.5–5.0), Rich Post-Watch Context, Undated Backfills, and Standalone Head-to-Head Ranking"
status: Accepted
domain: "Domain Model"
date: '2026-12-27'
---

# ADR-0030: Half-Star Ratings (0.5–5.0), Rich Post-Watch Context, Undated Backfills, and Standalone Head-to-Head Ranking

## Status
Accepted

## Context
Extending `ADR-0025` and `ADR-0026`, Sam wants higher-precision post-watch ratings (`0.5`–`5.0` stars), richer contextual capture (curated craft/vibe standout chips, direct `recommended_by` attribution, and undated historical backfills that do not skew daily streaks or annual timelines), portable personal exports + token hygiene, and a standalone Head-to-Head movie ranking arena decoupled from daily watch logging.

## Decision
1. **Half-Star Ratings (`0.5–5.0`)**:
   - `Rating` and `WatchRecord.rating` in `library/domain.py` accept discrete half-star floats in `[0.5, 5.0]` (`0.5` step increments; `10` values), persisted as SQL `Float` with CHECK constraint `(rating * 2) = CAST(rating * 2 AS INTEGER)` across `library_entries.current_rating` and `watch_events.rating`.
   - Historical integer `1..5` ratings remain valid (`1.0..5.0`) and `v1_migration` SHA-256 verification preserves integer serialization (`int(round(r))`).
2. **Rich Post-Watch Context & Undated Backfills**:
   - `WatchEvent` keeps coarse `watch_format` (`theater`, `home`, `airplane`) and adds `standout_aspects` (JSON list from 8 curated craft/vibe slugs: `direction`, `acting`, `screenplay`, `visuals`, `score`, `pacing`, `ending`, `vibe`) and `has_exact_date: bool = True` (`watch_platform` was retired in `TASK-0160` via `0012_drop_watch_platform` to keep watch input streamlined).
   - Analytics & Wrapped exclude `has_exact_date=False` watches from streaks, `ActivityHeatmap`, weekday/monthly pace, and calendar-year `Wrapped` while including them in All-Time library, genre, people, aspect, and rating totals.
3. **Standalone Head-to-Head Movie Ranking**:
   - Modeled in `library` (`movie_rankings` / pairwise duel records) seeded by `0.5–5.0` star tiers via binary insertion, intentionally decoupled from `POST /api/v1/library/watches` so daily logging stays under 10 seconds.

## Consequences
- Preserves `<$2/month` serverless Neon/Lambda posture with zero external dependencies and lossless backward compatibility with all existing watches.
