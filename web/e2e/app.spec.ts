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

test("Cookie BFF login, inline debounced search, poster cards, rewatch, analytics, and WCAG AA", async ({
  page,
}) => {
  await page.goto("/");
  await expectAccessible(page, "signed-out landing");

  // 1. Real Cookie BFF login redirect -> mock OIDC -> callback -> HttpOnly cookies
  await page.getByRole("link", { name: /sign in with identity service/i }).click();
  const searchInput = page.getByRole("combobox", { name: /Search movies to add/i });
  await expect(searchInput).toBeVisible();
  await expect(page.getByRole("button", { name: /^Import$/i })).toHaveCount(0);
  await expectAccessible(page, "empty home with inline composer");

  // 2. Debounced autocomplete search right on the home page (no Search button needed)
  await searchInput.fill("Dune");
  const option = page.getByRole("option", { name: /Dune: Part Two/i });
  await expect(option).toBeVisible();
  await expectAccessible(page, "autocomplete dropdown open");
  await option.click();

  // 3. Rate with inline gold stars + date and save
  await page.getByRole("radio", { name: "5 stars" }).click();
  await page.getByLabel(/Watch Date/i).fill("2025-01-10");
  await page.getByRole("button", { name: /Save Watch/i }).click();

  await expect(page.getByRole("heading", { name: "Dune: Part Two" })).toBeVisible();
  await expect(page.getByAltText("Dune: Part Two poster")).toBeVisible();
  await expect(page.getByText(/Dir\. Denis Villeneuve/i)).toBeVisible();
  await expect(page.getByText("1 watch")).toBeVisible();
  await expectAccessible(page, "populated poster library");

  // 4. Log rewatch from card -> pre-fills inline composer
  await page.getByRole("button", { name: /Log Rewatch/i }).click();
  await page.getByRole("radio", { name: "4 stars" }).click();
  await page.getByLabel(/Watch Date/i).fill("2026-12-19");
  await page.getByRole("button", { name: /Save Watch/i }).click();

  await expect(page.getByText("2 watches")).toBeVisible();
  await expect(page.getByText("4 / 5")).toBeVisible();

  // 5. Viewing analytics
  await page.getByRole("button", { name: "Analytics" }).click();
  await expect(page.getByText("Unique Movies")).toBeVisible();
  await expect(page.getByText("Total Watches")).toBeVisible();
  await expectAccessible(page, "analytics view");
});
