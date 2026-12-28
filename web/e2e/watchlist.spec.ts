import { expect, test } from "@playwright/test";
import { expectAccessible, logMovieWatch, signInWithGoogle } from "./helpers";

test("Watchlist lifecycle: add/merge recommender, filter/pick, 3 view modes, auto-watched sync, Analytics cross-link & WCAG AA", async ({
  page,
}) => {
  await page.goto("/");
  await signInWithGoogle(page);

  // Mobile BottomNav CTA starts as + Log on Movies tab
  const mobileNav = page.getByRole("navigation", { name: "Mobile navigation" });
  await expect(mobileNav.getByRole("button", { name: "+ Log" })).toBeVisible();

  // Switch to Watchlist -> mobile BottomNav CTA switches contextually to + Add
  await page.getByRole("button", { name: "Watchlist" }).first().click();
  await expect(mobileNav.getByRole("button", { name: "+ Add" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Add to Watchlist" })).toBeVisible();
  await expectAccessible(page, "empty watchlist");

  const watchlistSection = page.getByRole("region", { name: "Watchlist recommendations" });

  // 1. Add Dune: Part Two with recommender Maya, tag imax, and notes
  const wlSearch = page.getByRole("combobox", { name: /Search movies to add to watchlist/i });
  await wlSearch.fill("Dune");
  await page.getByRole("option", { name: /Dune: Part Two/i }).click();
  const addDialog = page.getByRole("dialog", { name: /Dune: Part Two/i });
  await expect(addDialog).toBeVisible();
  await expectAccessible(page, "add to watchlist modal");
  await addDialog.getByLabel("Recommended by", { exact: true }).fill("Maya");
  await addDialog.getByLabel("Recommended by", { exact: true }).press("Enter");
  await addDialog.getByLabel("Watchlist tags", { exact: true }).fill("imax");
  await addDialog.getByLabel("Watchlist tags", { exact: true }).press("Enter");
  await addDialog.getByLabel("Recommendation notes", { exact: true }).fill("See on biggest screen");
  await addDialog.getByRole("button", { name: "Save to Watchlist" }).click();
  await expect(addDialog).toHaveCount(0);

  await expect(page.getByRole("heading", { name: /Recently Added/i })).toBeVisible();
  await expect(
    watchlistSection.getByRole("button", { name: "Dune: Part Two", exact: true }),
  ).toBeVisible();

  await page.setViewportSize({ width: 1280, height: 800 });
  const headingBox = await watchlistSection.getByRole("heading", { name: /Recently Added/i }).boundingBox();
  const sortBox = await watchlistSection.getByLabel("Sort by").boundingBox();
  expect(headingBox).not.toBeNull();
  expect(sortBox).not.toBeNull();
  expect(Math.abs(headingBox!.y - sortBox!.y)).toBeLessThan(24);
  await page.setViewportSize({ width: 412, height: 915 });

  // 2. Add Arrival with recommender Sam & tag sci-fi
  await wlSearch.fill("Arrival");
  await page.getByRole("option", { name: /Arrival/i }).click();
  const arrivalDialog = page.getByRole("dialog", { name: /Arrival/i });
  await arrivalDialog.getByLabel("Recommended by", { exact: true }).fill("Sam");
  await arrivalDialog.getByLabel("Recommended by", { exact: true }).press("Enter");
  await arrivalDialog.getByLabel("Watchlist tags", { exact: true }).fill("sci-fi");
  await arrivalDialog.getByLabel("Watchlist tags", { exact: true }).press("Enter");
  await arrivalDialog.getByRole("button", { name: "Save to Watchlist" }).click();
  await expect(arrivalDialog).toHaveCount(0);
  await expect(
    watchlistSection.getByRole("button", { name: "Arrival", exact: true }),
  ).toBeVisible();

  // 3. +1 Recommender merge on Dune: Part Two
  await wlSearch.fill("Dune");
  const duneOption = page.getByRole("option", { name: /Dune: Part Two/i });
  await expect(duneOption).toContainText("On Watchlist");
  await duneOption.click();
  const mergeDialog = page.getByRole("dialog", { name: /Dune: Part Two/i });
  await mergeDialog.getByLabel("Recommended by", { exact: true }).fill("Jordan");
  await mergeDialog.getByLabel("Recommended by", { exact: true }).press("Enter");
  await mergeDialog.getByRole("button", { name: "Save to Watchlist" }).click();
  await expect(mergeDialog).toHaveCount(0);
  await expect(watchlistSection.getByText("👤 Jordan").first()).toBeVisible();
  await expect(watchlistSection.getByText("👤 Maya").first()).toBeVisible();
  await expectAccessible(page, "populated watchlist feed");

  // 4. Filter-aware Pick a Watch banner
  await watchlistSection.getByRole("button", { name: "Pick a Watch" }).click();
  await expect(page.getByRole("region", { name: "Watchlist suggestion" })).toBeVisible();
  await page.getByRole("button", { name: "Dismiss" }).click();

  // 5. Filter Watchlist flyout by recommender Maya
  await watchlistSection.getByRole("button", { name: /^Filters$/i }).click();
  const filterDialog = page.getByRole("dialog", { name: "Filter Watchlist" });
  await expect(filterDialog).toBeVisible();
  await expectAccessible(page, "watchlist filter flyout");
  await filterDialog.getByLabel("Filter by recommender", { exact: true }).fill("Maya");
  await filterDialog.getByRole("button", { name: "Show Results" }).click();
  await expect(filterDialog).toHaveCount(0);
  await expect(
    watchlistSection.getByRole("button", { name: "Dune: Part Two", exact: true }),
  ).toBeVisible();
  await expect(
    watchlistSection.getByRole("button", { name: "Arrival", exact: true }),
  ).toHaveCount(0);
  await watchlistSection.getByRole("button", { name: /Clear filters/i }).click();
  await expect(
    watchlistSection.getByRole("button", { name: "Arrival", exact: true }),
  ).toBeVisible();

  // 6. Verify inline Edit details accordion, Compact List, and clean Poster Wall + MovieDetailDrawer provenance
  await watchlistSection.getByRole("button", { name: "Edit details" }).first().click();
  await expect(watchlistSection.locator(".enrichment-panel")).toBeVisible();
  await expectAccessible(page, "watchlist inline details open");
  await watchlistSection.getByRole("button", { name: "Close details" }).first().click();

  await watchlistSection.getByRole("button", { name: "List", exact: true }).click();
  const compactList = watchlistSection.getByRole("list", { name: "Compact watchlist" });
  await expect(compactList).toBeVisible();
  await expect(compactList.locator("article.compact-watch-row.card")).toHaveCount(2);
  await expectAccessible(page, "watchlist compact list");

  await watchlistSection.getByRole("button", { name: "Poster", exact: true }).click();
  const wall = watchlistSection.getByLabel("Watchlist poster wall");
  await expect(wall).toBeVisible();
  await expect(wall.getByText("On Watchlist")).toHaveCount(0);
  await expectAccessible(page, "watchlist poster wall");

  await wall.getByRole("button", { name: /Inspect Dune: Part Two/i }).click();
  const detailDrawer = page.getByRole("dialog", { name: /Dune: Part Two/i });
  await expect(detailDrawer.getByText("Recommendation")).toBeVisible();
  await expect(detailDrawer.getByRole("button", { name: "+ Log Watch" })).toBeVisible();
  await detailDrawer.getByRole("button", { name: "Close movie details" }).click();
  await expect(detailDrawer).toHaveCount(0);

  // 7. Log watch on Movies tab -> Watchlist auto-marks Dune: Part Two as Watched
  await page.getByRole("button", { name: "Movies" }).first().click();
  await logMovieWatch(page, {
    query: "Dune",
    optionPattern: /Dune: Part Two/i,
    stars: 5,
    watchDate: "2026-12-20",
  });

  await page.getByRole("button", { name: "Watchlist" }).first().click();
  await expect(
    watchlistSection.getByRole("button", { name: "Arrival", exact: true }),
  ).toBeVisible();
  await expect(
    watchlistSection.getByRole("button", { name: "Dune: Part Two", exact: true }),
  ).toHaveCount(0);
  await watchlistSection.getByRole("button", { name: /^Watched \(1\)$/i }).click();
  await expect(
    watchlistSection.getByRole("button", { name: "Dune: Part Two", exact: true }),
  ).toBeVisible();
  await expect(watchlistSection.getByText(/Watched · 5 ★/)).toBeVisible();

  // 8. Analytics Recommendations & Top Recommenders cross-link back to Watchlist
  await page.getByRole("button", { name: "Analytics" }).first().click();
  const recCard = page.getByRole("region", { name: "Recommendations and top recommenders" });
  await expect(recCard).toBeVisible();
  await expect(recCard.getByRole("button", { name: "Watched: 1 (50%)", exact: true })).toBeVisible();
  await expect(
    recCard.getByRole("button", { name: "Unwatched: 1 (50%)", exact: true }),
  ).toBeVisible();
  await expectAccessible(page, "analytics with recommendations card");

  await recCard.getByRole("button", { name: "Inspect recommendations from Maya" }).click();
  const drilldown = page.getByRole("dialog", { name: "Recommended by Maya" });
  await expect(drilldown).toBeVisible();
  await expectAccessible(page, "recommender drilldown flyout");
  await drilldown.getByRole("button", { name: "Open in Watchlist →" }).click();
  await expect(drilldown).toHaveCount(0);

  await expect(page.getByRole("heading", { name: /Filtered Watchlist/i })).toBeVisible();
  await expect(
    watchlistSection.getByRole("button", { name: "Dune: Part Two", exact: true }),
  ).toBeVisible();
});
