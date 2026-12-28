---
id: '0159'
title: "Launch standalone Duel Arena and #1..#N Ranked Leaderboard from Movies"
status: Accepted
created: 2026-12-27
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-159"
governing_prd: "PRD-0016"
scenarios:
  - "Selecting Rank mode in Movies opens the keyboard-accessible Duel Arena and #1..#N Leaderboard"
---

# US-0159 — Launch standalone Duel Arena and #1..#N Ranked Leaderboard from Movies

## Governing PRD
- [`PRD-0016: Standalone Head-to-Head Movie Ranker and Personal Leaderboard`](../../product/accepted/prd-0016-standalone-head-to-head-movie-ranker.md)

## User Story

**As a** Quinn,
**I want** a standalone Rank mode launched from Movies featuring a side-by-side Duel Arena and a live #1..#N Leaderboard,
**So that** mobile navigation stays compact while users enjoy rapid pairwise comparisons and keyboard/pointer reordering.

## Acceptance Criteria

```gherkin
Scenario: Selecting Rank mode in Movies opens the keyboard-accessible Duel Arena and #1..#N Leaderboard
  Given a user on the Movies tab
  When activating Rank mode, picking duel winners via click or Arrow keys, skipping pairs, or filtering the #1..#N leaderboard
  Then rankings update live in the UI and pass Playwright E2E and WCAG AA axe checks without altering LogWatchModal
```
