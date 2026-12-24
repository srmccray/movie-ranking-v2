import { expect, test } from "@playwright/test";
import { expectAccessible, signInWithGoogle } from "./helpers";

test("Theme System: System default, Light/Dark switching, non-repeating ambient canvas & WCAG AA", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");

  // Signed-out short viewport covers >= 100vh with no repeating background
  const bgCheck = await page.evaluate(() => {
    const bodyStyle = window.getComputedStyle(document.body);
    const beforeStyle = window.getComputedStyle(document.body, "::before");
    return {
      theme: document.documentElement.getAttribute("data-theme"),
      bodyBg: bodyStyle.backgroundColor,
      bodyMinH: parseFloat(bodyStyle.minHeight || "0"),
      viewportH: window.innerHeight,
      beforePos: beforeStyle.position,
      beforeRepeat: beforeStyle.backgroundRepeat,
    };
  });
  expect(bgCheck.theme).toBe("dark");
  expect(bgCheck.bodyBg).toBe("rgba(0, 0, 0, 0)");
  expect(bgCheck.bodyMinH).toBeGreaterThanOrEqual(bgCheck.viewportH);
  expect(bgCheck.beforePos).toBe("fixed");
  expect(bgCheck.beforeRepeat).toContain("no-repeat");

  // Sign in and toggle Light mode + Backdrops inside Account menu
  await signInWithGoogle(page);
  await expectAccessible(page, "dark mode home");

  await page.getByRole("button", { name: /Account menu/i }).click();
  await page.getByRole("button", { name: "Velvet Cinema" }).click();
  expect(await page.evaluate(() => document.documentElement.getAttribute("data-backdrop"))).toBe(
    "velvet_cinema",
  );
  expect(
    await page.evaluate(
      () => window.getComputedStyle(document.querySelector(".ambient-backdrop")!, "::before").animationName,
    ),
  ).toBe("mr-aura-drift-a");
  await page.getByRole("button", { name: "Obsidian Minimal" }).click();
  expect(await page.evaluate(() => document.documentElement.getAttribute("data-backdrop"))).toBe(
    "minimal",
  );
  expect(
    await page.evaluate(
      () => window.getComputedStyle(document.querySelector(".ambient-backdrop")!, "::before").animationName,
    ),
  ).toBe("none");
  await page.getByRole("button", { name: "Genre Aura" }).click();
  expect(
    await page.evaluate(
      () => window.getComputedStyle(document.querySelector(".ambient-backdrop")!, "::before").animationName,
    ),
  ).toBe("mr-aura-drift-a");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(
    await page.evaluate(
      () => window.getComputedStyle(document.querySelector(".ambient-backdrop")!, "::before").animationName,
    ),
  ).toBe("none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByRole("button", { name: "Light" }).click();
  expect(await page.evaluate(() => document.documentElement.getAttribute("data-theme"))).toBe(
    "light",
  );
  await expectAccessible(page, "light mode home");

  // Verify Analytics & Wrapped pass WCAG AA in Light mode (with bell curve SVG stage visible)
  await page.getByRole("button", { name: "Analytics" }).first().click();
  await expect(page.getByRole("heading", { name: "Viewing Analytics" })).toBeVisible();
  await expect(page.locator(".bell-curve-svg")).toBeVisible();
  await expectAccessible(page, "light mode analytics");

  await page.getByRole("button", { name: "Wrapped" }).first().click();
  await expect(page.getByRole("heading", { name: "Year in Review" })).toBeVisible();
  await expectAccessible(page, "light mode wrapped");

  // Switch back to Dark via System and verify Dark mode Analytics + Wrapped
  await page.getByRole("button", { name: /Account menu/i }).click();
  await page.getByRole("button", { name: "System" }).click();
  expect(await page.evaluate(() => document.documentElement.getAttribute("data-theme"))).toBe(
    "dark",
  );
  await expectAccessible(page, "dark mode wrapped");

  // Verify static logo/favicon/manifest assets and brand lockup home click
  for (const asset of ["/logo-mark.png", "/favicon-32x32.png", "/site.webmanifest"]) {
    const resp = await page.request.get(asset);
    expect(resp.status(), `${asset} should return 200`).toBe(200);
  }
  await page.getByRole("button", { name: "Analytics" }).first().click();
  await expect(page.locator(".bell-curve-svg")).toBeVisible();
  for (const [vw, vh, expectedRows] of [
    [1024, 800, 1],
    [720, 800, 2],
    [390, 844, 3],
  ] as const) {
    await page.setViewportSize({ width: vw, height: vh });
    const kpiGeometry = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll<HTMLElement>(".analytics-kpi-card"));
      const rows = new Set(cards.map((c) => Math.round(c.getBoundingClientRect().y)));
      return {
        count: cards.length,
        rowCount: rows.size,
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });
    expect(kpiGeometry.count).toBe(6);
    expect(kpiGeometry.rowCount).toBe(expectedRows);
    expect(kpiGeometry.overflow).toBe(false);

    const barOverlap = await page.evaluate(() => {
      const rows = Array.from(document.querySelectorAll<HTMLElement>(".decade-row"));
      return rows
        .map((row) => {
          const label = row.querySelector<HTMLElement>(".decade-label");
          const track = row.querySelector<HTMLElement>(".bar-track");
          if (!label || !track) return null;
          return {
            text: label.textContent ?? "",
            labelRight: label.getBoundingClientRect().right,
            trackLeft: track.getBoundingClientRect().left,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null && x.labelRight > x.trackLeft + 1);
    });
    expect(barOverlap).toEqual([]);
  }
  await page.setViewportSize({ width: 1024, height: 800 });
  await expectAccessible(page, "dark mode analytics");
  await page.getByRole("button", { name: "Movie Ranking home" }).click();
  await expect(page.getByRole("combobox", { name: /Search movies to add/i })).toBeVisible();
});