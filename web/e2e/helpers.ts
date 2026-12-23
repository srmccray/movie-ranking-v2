import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export async function expectAccessible(page: Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  const severe = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  expect(severe, `WCAG AA violations on ${label}: ${JSON.stringify(severe)}`).toEqual([]);
}

export async function signInWithGoogle(page: Page) {
  await page.getByRole("link", { name: /continue with google/i }).click();
  const searchInput = page.getByRole("combobox", { name: /Search movies to add/i });
  await expect(searchInput).toBeVisible();
  return searchInput;
}

export async function logMovieWatch(
  page: Page,
  options: { query: string; optionPattern: RegExp; stars: number; watchDate: string },
) {
  const searchInput = page.getByRole("combobox", { name: /Search movies to add/i });
  await searchInput.fill(options.query);
  await page.getByRole("option", { name: options.optionPattern }).click();
  await page
    .getByRole("radiogroup", { name: "Your rating" })
    .getByRole("radio", { name: `${options.stars} stars` })
    .click();
  await page.getByLabel("Watch Date", { exact: true }).fill(options.watchDate);
  await page.getByRole("button", { name: /Save Watch/i }).click();
}
