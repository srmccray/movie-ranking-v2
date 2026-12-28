import { expect, test } from "@playwright/test";
import { expectAccessible, logMovieWatch, signInWithGoogle } from "./helpers";

test("Standalone Rank mode: Duel Arena, ArrowLeft duel, skip, scoped filter, manual reorder & WCAG AA", async ({
  page,
}) => {
  await page.goto("/");
  await signInWithGoogle(page);

  // Daily watch logging remains fast with zero forced head-to-head comparison prompts
  await logMovieWatch(page, {
    query: "Dune",
    optionPattern: /Dune: Part Two/i,
    stars: 5,
    watchDate: "2026-12-01",
  });
  await logMovieWatch(page, {
    query: "Arrival",
    optionPattern: /Arrival/i,
    stars: 5,
    watchDate: "2026-12-02",
  });
  await logMovieWatch(page, {
    query: "Blade Runner",
    optionPattern: /Blade Runner 2049/i,
    stars: 4,
    watchDate: "2026-12-03",
  });

  // Launch standalone Rank mode from Movies toolbar
  await page.getByRole("button", { name: "Rank", exact: true }).click();
  const arena = page.getByRole("region", { name: "Head-to-head duel arena" });
  const leaderboard = page.getByRole("region", { name: "Personal ranked leaderboard" });
  await expect(arena).toBeVisible();
  await expect(leaderboard).toBeVisible();
  await expectAccessible(page, "rank arena and leaderboard");

  // Win a duel via ArrowLeft keyboard shortcut
  await page.keyboard.press("ArrowLeft");
  await expect(arena.getByText(/1 duels completed/i)).toBeVisible();

  // Skip next matchup if available
  const skipBtn = arena.getByRole("button", { name: "Skip Matchup" });
  if (await skipBtn.isVisible()) {
    await skipBtn.click();
  }

  // Filter leaderboard by year 2017 -> Blade Runner 2049 becomes scoped #1
  await leaderboard.getByLabel("Filter leaderboard by year").selectOption("2017");
  await expect(leaderboard.getByText("#1", { exact: true })).toBeVisible();
  await expect(leaderboard.getByRole("button", { name: "Blade Runner 2049" })).toBeVisible();

  // Reset to All-Time and manually move Blade Runner 2049 up
  await leaderboard.getByRole("button", { name: "All-Time" }).click();
  await leaderboard.getByRole("button", { name: "Move Blade Runner 2049 up" }).click();
  await expect(leaderboard.locator(".rank-leaderboard-row").nth(1)).toContainText(
    "Blade Runner 2049",
  );
  await expectAccessible(page, "rank leaderboard after reorder");
});
