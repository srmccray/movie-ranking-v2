import { expect, test } from "@playwright/test";
import { expectAccessible, signInWithGoogle } from "./helpers";

test("Post-watch context, backfill filters, vocabulary manager, vault export & WCAG AA", async ({
  page,
}) => {
  await page.goto("/");
  await signInWithGoogle(page);

  // 1. Log Dune: Part Two with half-star rating (4.5), Theater + IMAX, Visuals, and companion "alice"
  const searchInput = page.getByRole("combobox", { name: /Search movies to add/i });
  await searchInput.fill("Dune");
  await page.getByRole("option", { name: /Dune: Part Two/i }).click();

  const dialog = page.getByRole("dialog", { name: /Dune: Part Two/i });
  await expect(dialog).toBeVisible();
  const fiveStar = dialog
    .getByRole("radiogroup", { name: "Your rating" })
    .getByRole("radio", { name: "5 stars" });
  await fiveStar.click();
  await fiveStar.press("ArrowLeft");
  await dialog.getByRole("button", { name: /Theater/i }).click();
  await dialog.getByRole("button", { name: "IMAX", exact: true }).click();
  await dialog.getByRole("button", { name: "Visuals", exact: true }).click();
  await dialog.getByRole("button", { name: "+ Add details" }).click();
  await dialog.getByLabel("Watched with", { exact: true }).fill("alice");
  await dialog.getByLabel("Watched with", { exact: true }).press("Enter");
  await dialog.getByRole("button", { name: /Save Watch/i }).click();
  await expect(dialog).toHaveCount(0);

  // 2. Log Arrival as an undated backfill ("Seen previously") without platform/companions/notes
  await searchInput.fill("Arrival");
  await page.getByRole("option", { name: /Arrival/i }).click();
  const arrivalDialog = page.getByRole("dialog", { name: /Arrival/i });
  await arrivalDialog
    .getByRole("radiogroup", { name: "Your rating" })
    .getByRole("radio", { name: "4 stars" })
    .click();
  await arrivalDialog.getByLabel("Seen previously (no exact date)").check();
  await arrivalDialog.getByRole("button", { name: /Save Watch/i }).click();
  await expect(arrivalDialog).toHaveCount(0);

  await expect(page.getByText("Seen previously").first()).toBeVisible();

  // 3. Open MovieDetailDrawer on Dune: Part Two & verify WCAG AA + watch history row
  await page.getByRole("button", { name: "Dune: Part Two", exact: true }).first().click();
  const detailDrawer = page.getByRole("dialog", { name: /Dune: Part Two/i });
  await expect(detailDrawer).toBeVisible();
  await expectAccessible(page, "movie detail drawer with watch history");
  await detailDrawer.getByRole("button", { name: "Close movie details" }).click();
  await expect(detailDrawer).toHaveCount(0);

  // 4. Filter by Missing Details -> Undated / Migrated in LibraryFilterFlyout
  await page.getByRole("button", { name: /^Filters/i }).click();
  const filterDrawer = page.getByRole("dialog", { name: "Filter Watched Library" });
  await expect(filterDrawer).toBeVisible();
  await expectAccessible(page, "library filter flyout with missing details");
  await filterDrawer.getByRole("button", { name: "Undated / Migrated" }).click();
  await filterDrawer.getByRole("button", { name: "Show Results" }).click();
  await expect(filterDrawer).toHaveCount(0);

  const moviesRegion = page.getByRole("region", { name: "Watched movies" });
  await expect(moviesRegion.getByRole("button", { name: "Arrival", exact: true })).toBeVisible();
  await expect(
    moviesRegion.getByRole("button", { name: "Dune: Part Two", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(
    moviesRegion.getByRole("button", { name: "Dune: Part Two", exact: true }),
  ).toBeVisible();

  // 5. Open Account menu -> Manage People & Tags, rename "alice" -> "Alice"
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("button", { name: "Manage People & Tags" }).click();
  const vocabDrawer = page.getByRole("dialog", { name: "Manage People & Tags" });
  await expect(vocabDrawer).toBeVisible();
  await expectAccessible(page, "vocabulary manager drawer");
  await vocabDrawer.getByRole("button", { name: "Rename" }).first().click();
  await vocabDrawer.getByLabel("Rename alice").fill("Alice");
  await vocabDrawer.getByRole("button", { name: "Save" }).click();
  await expect(vocabDrawer.getByText(/Updated 1 entry/i)).toBeVisible();
  await vocabDrawer.getByRole("button", { name: "Done" }).click();
  await expect(vocabDrawer).toHaveCount(0);
  await expect(moviesRegion.getByText("👤 Alice").first()).toBeVisible();

  // 6. Export JSON and CSV from Account menu
  await page.getByRole("button", { name: "Account menu" }).click();
  const jsonDownloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export JSON" }).click();
  const jsonDownload = await jsonDownloadPromise;
  expect(jsonDownload.suggestedFilename()).toBe("movie-ranking-vault.json");

  const csvDownloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  const csvDownload = await csvDownloadPromise;
  expect(csvDownload.suggestedFilename()).toBe("movie-ranking-vault.csv");

  // 7. Open Analytics -> verify Platforms & Screenings and What Stood Out cards + WCAG AA
  await page.getByRole("button", { name: "Analytics" }).first().click();
  await expect(page.getByRole("heading", { name: "Platforms & Screenings" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What Stood Out (Craft & Vibes)" })).toBeVisible();
  await expectAccessible(page, "analytics with platforms and standout craft");
});
