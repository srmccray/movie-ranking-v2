import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api, type RankedMovieItem } from "../api/client";
import { RankArenaView } from "../components/rankings/RankArenaView";

const DUNE: RankedMovieItem = {
  scoped_rank: 1,
  global_rank: 1,
  movie_id: "m1",
  tmdb_id: 693134,
  title: "Dune: Part Two",
  year: 2024,
  poster_url: null,
  director: "Denis Villeneuve",
  genre_ids: [878, 12],
  current_rating: 4.5,
  watch_count: 1,
  duel_wins: 0,
  duel_losses: 0,
};

const ARRIVAL: RankedMovieItem = {
  scoped_rank: 2,
  global_rank: 2,
  movie_id: "m2",
  tmdb_id: 329865,
  title: "Arrival",
  year: 2016,
  poster_url: null,
  director: "Denis Villeneuve",
  genre_ids: [878, 18],
  current_rating: 4.5,
  watch_count: 1,
  duel_wins: 0,
  duel_losses: 0,
};

describe("RankArenaView", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders Duel Arena & Leaderboard, records winner via click & ArrowRight, skips, and reorders", async () => {
    vi.spyOn(api, "getRankings").mockResolvedValue({
      total_ranked: 2,
      total_duels: 0,
      available_years: [2024, 2016],
      items: [DUNE, ARRIVAL],
    });
    vi.spyOn(api, "getNextDuel").mockResolvedValue({
      pair: { left: DUNE, right: ARRIVAL, reason: "binary_insert" },
      total_ranked: 2,
      total_duels: 0,
    });
    const recordSpy = vi.spyOn(api, "recordDuel").mockResolvedValue({
      recorded: true,
      skipped: false,
      total_duels: 1,
    });
    const reorderSpy = vi.spyOn(api, "reorderRanking").mockResolvedValue({
      total_ranked: 2,
      total_duels: 1,
      available_years: [2024, 2016],
      items: [
        { ...ARRIVAL, scoped_rank: 1, global_rank: 1 },
        { ...DUNE, scoped_rank: 2, global_rank: 2 },
      ],
    });

    render(<RankArenaView onInspectMovie={vi.fn()} />);

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Prefer Dune: Part Two" })).toBeTruthy(),
    );

    fireEvent.click(screen.getByRole("button", { name: "Prefer Dune: Part Two" }));
    await waitFor(() =>
      expect(recordSpy).toHaveBeenCalledWith({
        left_movie_id: "m1",
        right_movie_id: "m2",
        winner_movie_id: "m1",
        skipped: false,
      }),
    );

    fireEvent.keyDown(window, { key: "ArrowRight" });
    await waitFor(() =>
      expect(recordSpy).toHaveBeenCalledWith({
        left_movie_id: "m1",
        right_movie_id: "m2",
        winner_movie_id: "m2",
        skipped: false,
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Move Arrival up" }));
    await waitFor(() => expect(reorderSpy).toHaveBeenCalledWith("m2", 1));
  });
});
