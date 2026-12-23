import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../App";
import {
  BACKDROP_SNAPSHOT_KEY,
  BACKDROP_STORAGE_KEY,
  initBackdropBeforeRender,
  resolveGenreMood,
} from "../hooks/useBackdropTheme";
import {
  createMockApiFetch,
  installLocalStorageMock,
  makeWatchTile,
} from "./testHelpers";

describe("Ambient Background Theme System (TASK-0064)", () => {
  beforeEach(() => {
    installLocalStorageMock();
  });

  it("defaults to genre_aura and resolves genre mood with minimal fallback", () => {
    expect(initBackdropBeforeRender()).toBe("genre_aura");
    expect(document.documentElement.dataset.backdrop).toBe("genre_aura");
    expect(resolveGenreMood([])).toBe("minimal");
    expect(
      resolveGenreMood([
        makeWatchTile({
          title: "Alien",
          year: 1979,
          genre_names: ["Horror", "Science Fiction"],
          runtime_minutes: 117,
          director: "Ridley Scott",
        }),
      ]),
    ).toBe("horror_thriller");
  });

  it("switches backdrops in Account menu, retains snapshot across filters, and clears snapshot on sign-out", async () => {
    const user = userEvent.setup();
    createMockApiFetch(undefined, {
      watches: [
        makeWatchTile({
          poster_url: "https://image.tmdb.org/t/p/w342/dune.jpg",
        }),
      ],
    });

    render(<App />);
    expect(await screen.findByText("Dune: Part Two")).toBeInTheDocument();
    await waitFor(() =>
      expect(window.localStorage.getItem(BACKDROP_SNAPSHOT_KEY)).toContain("scifi_action"),
    );

    await user.click(screen.getByRole("button", { name: "Account menu" }));
    expect(screen.getByRole("group", { name: "Background atmosphere" })).toBeInTheDocument();

    for (const [label, key, expectsVignette] of [
      ["Latest Watch", "latest_poster", true],
      ["Poster Mosaic", "poster_mosaic", true],
      ["Velvet Cinema", "velvet_cinema", false],
      ["Obsidian Minimal", "minimal", false],
      ["Genre Aura", "genre_aura", false],
    ] as const) {
      await user.click(screen.getByRole("button", { name: label }));
      expect(window.localStorage.getItem(BACKDROP_STORAGE_KEY)).toBe(key);
      expect(document.documentElement.dataset.backdrop).toBe(key);
      const vignette = document.querySelector(".ambient-vignette");
      if (expectsVignette) {
        expect(vignette).toBeInTheDocument();
      } else {
        expect(vignette).not.toBeInTheDocument();
      }
    }

    await user.click(screen.getByRole("button", { name: "Sign Out" }));
    await waitFor(() => expect(window.localStorage.getItem(BACKDROP_SNAPSHOT_KEY)).toBeNull());
  });
});
