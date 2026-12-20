import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

async function expectAccessible(page: import("@playwright/test").Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  const severe = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  expect(severe, `WCAG AA violations on ${label}: ${JSON.stringify(severe)}`).toEqual([]);
}

test("Cookie BFF login, mobile quick-add, rewatch, analytics, Prime import, and WCAG AA", async ({
  page,
}) => {
  await page.goto("/");
  await expectAccessible(page, "signed-out landing");

  // 1. Real Cookie BFF login redirect -> mock OIDC -> callback -> HttpOnly cookies
  await page.getByRole("link", { name: /sign in with identity service/i }).click();
  await expect(page.getByRole("button", { name: /\+ Log Watch/i })).toBeVisible();
  await expectAccessible(page, "empty library");

  // 2. Mobile quick-add (1 tap from home screen)
  await page.getByRole("button", { name: /\+ Log Watch/i }).click();
  await expectAccessible(page, "quick-add search modal");
  await page.getByLabel(/Movie Title/i).fill("Dune");
  await page.getByRole("button", { name: /^Search$/i }).click();
  await page.getByRole("button", { name: /Dune: Part Two/i }).click();
  await page.getByLabel(/Rating/i).selectOption("5");
  await page.getByLabel(/Watch Date/i).fill("2025-01-10");
  await page.getByRole("button", { name: /Save Watch/i }).click();

  await expect(page.getByText(/Dune: Part Two/i)).toBeVisible();
  await expect(page.getByText("1 watch")).toBeVisible();

  // 3. Log rewatch without losing earlier watch
  await page.getByRole("button", { name: /Log Rewatch/i }).click();
  await page.getByLabel(/Rating/i).selectOption("4");
  await page.getByLabel(/Watch Date/i).fill("2026-12-19");
  await page.getByRole("button", { name: /Save Watch/i }).click();

  await expect(page.getByText("2 watches")).toBeVisible();
  await expect(page.getByText("4 / 5")).toBeVisible();
  await expectAccessible(page, "populated library");

  // 4. Viewing analytics
  await page.getByRole("button", { name: "Analytics" }).click();
  await expect(page.getByText("Unique Movies")).toBeVisible();
  await expect(page.getByText("Total Watches")).toBeVisible();
  await expectAccessible(page, "analytics view");

  // 5. Amazon Prime CSV import
  await page.getByRole("button", { name: "Import" }).click();
  const csvContent =
    "Date Watched,Type,Title,Episode Title\n2025-05-01,Movie,Arrival,\n";
  await page.getByLabel(/Upload Watch History CSV/i).setInputFiles({
    name: "prime.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csvContent, "utf-8"),
  });
  await expect(page.getByText("Found 1 movies (0 TV episodes filtered).")).toBeVisible();
  await page.getByRole("button", { name: /Commit Import/i }).click();
  await expect(page.getByRole("status")).toContainText("Added 1");
  await expectAccessible(page, "import view");

  await page.getByRole("button", { name: "Library" }).click();
  await expect(page.getByText(/Arrival/i)).toBeVisible();
});
