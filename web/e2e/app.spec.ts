import { expect, test } from "@playwright/test";
import { expectAccessible, logMovieWatch, signInWithGoogle } from "./helpers";

test("Cookie BFF login, per-watch inline-editable tiles, rewatch tile, ActivityHeatmap, and WCAG AA", async ({
  page,
}) => {
  await page.goto("/");
  await expectAccessible(page, "signed-out landing");

  // 1. Cookie BFF login -> home page with inline search
  const searchInput = await signInWithGoogle(page);
  await expectAccessible(page, "empty home with inline composer");

  // 2. Log initial watch via debounced autocomplete -> Option A Log-Watch Modal
  await searchInput.fill("Dune");
  await page.getByRole("option", { name: /Dune: Part Two/i }).click();
  const logDialog = page.getByRole("dialog", { name: /Dune: Part Two/i });
  await expect(logDialog).toBeVisible();
  const logPortalCheck = await logDialog.evaluate((el) => ({
    inBody: el.parentElement?.parentElement === document.body,
    scrollLeft: document.documentElement.scrollLeft,
  }));
  expect(logPortalCheck.inBody).toBe(true);
  expect(logPortalCheck.scrollLeft).toBe(0);
  const saveDisabledOpacity = await page
    .getByRole("button", { name: /Save Watch/i })
    .evaluate((el) => parseFloat(window.getComputedStyle(el).opacity));
  expect(saveDisabledOpacity).toBeLessThan(0.6);
  await expectAccessible(page, "log watch modal open");
  await page.getByRole("radio", { name: "5 stars" }).click();
  await page.getByLabel(/Watch Date/i).fill("2025-01-10");
  await page.getByRole("button", { name: /Save Watch/i }).click();

  await expect(page.getByRole("heading", { name: "Dune: Part Two" })).toHaveCount(1);
  await expect(page.getByRole("button", { name: /Log Rewatch/i })).toHaveCount(0);

  // 3. Search & log same movie again -> creates a second tile (Rewatch #2)
  await logMovieWatch(page, {
    query: "Dune",
    optionPattern: /Dune: Part Two/i,
    stars: 4,
    watchDate: "2026-12-19",
  });

  await expect(page.getByRole("heading", { name: "Dune: Part Two" })).toHaveCount(2);
  await expect(page.getByText("Rewatch #2")).toBeVisible();
  await expectAccessible(page, "two per-watch tiles in feed");

  // 4. Inline star edit on newer tile & delete newer tile -> earlier tile remains
  await page
    .getByRole("radiogroup", { name: /Rating for Dune: Part Two watched 2026-12-19/i })
    .getByRole("radio", { name: "3 stars" })
    .click();
  await expect(page.getByText("3 / 5")).toBeVisible();

  await page.getByRole("button", { name: /^Delete$/i }).first().click();
  await expect(page.getByRole("button", { name: /Confirm Delete/i })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /Confirm Delete/i })).toHaveCount(0);

  await page.getByRole("button", { name: /^Delete$/i }).first().click();
  await page.getByRole("button", { name: /Confirm Delete/i }).click();
  await expect(page.getByRole("heading", { name: "Dune: Part Two" })).toHaveCount(1);

  // 4b. Log Arrival (lower rating, older year, alphabetically first) and verify sort persists
  await logMovieWatch(page, {
    query: "Arrival",
    optionPattern: /Arrival/i,
    stars: 4,
    watchDate: "2026-12-20",
  });
  await expect(page.getByRole("heading", { name: "Arrival" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Watched at Home" }).first()).toBeVisible();

  // Recent puts Arrival first; Highest Rated puts Dune: Part Two (5 stars) first
  await expect(page.locator("article.movie-card-visual h3").first()).toHaveText("Arrival");
  const sortSelect = page.getByLabel(/Sort by/i);
  await sortSelect.selectOption("rating");
  await expect(page.locator("article.movie-card-visual h3").first()).toHaveText("Dune: Part Two");
  await expect(sortSelect).toHaveValue("rating");
  await sortSelect.selectOption("title");
  await expect(page.locator("article.movie-card-visual h3").first()).toHaveText("Arrival");
  await expect(sortSelect).toHaveValue("title");

  // 4c. Filter watched library, Pattern A Filters modal & Pick a Rewatch
  await page.getByRole("button", { name: /^Filters$/i }).click();
  await expect(page.getByRole("dialog", { name: /Filter Watched Library/i })).toBeVisible();
  await expectAccessible(page, "advanced library filters modal open");
  await page.getByRole("button", { name: "Close filters" }).click();

  const libSearch = page.getByRole("searchbox", { name: /Search watched library/i });
  await libSearch.fill("Amy Adams");
  await expect(page.getByRole("heading", { name: "Arrival" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Dune: Part Two" })).toHaveCount(0);
  await page.getByRole("button", { name: /Clear filters/i }).click();
  await expect(page.getByRole("heading", { name: "Dune: Part Two" })).toBeVisible();
  await page.getByRole("button", { name: /Pick a Rewatch/i }).click();
  await expect(page.getByText(/Tonight's Rewatch Pick:/i)).toBeVisible();
  await expectAccessible(page, "library with filters and rewatch pick");

  // 4d. Open DB-first Movie Detail Drawer, inspect metadata, check WCAG AA, close on Escape
  await page.locator("article.movie-card-visual h3 button").first().click();
  const drawer = page.getByRole("dialog");
  await expect(drawer).toBeVisible();
  const drawerPortalCheck = await drawer.evaluate((el) => ({
    inBody: el.parentElement?.parentElement === document.body,
    scrollLeft: document.documentElement.scrollLeft,
  }));
  expect(drawerPortalCheck.inBody).toBe(true);
  expect(drawerPortalCheck.scrollLeft).toBe(0);
  await expect(drawer.getByRole("link", { name: /View on IMDb/i })).toBeVisible();
  await expectAccessible(page, "movie detail drawer open");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // 4e. Inline companion/tag save renders immediately sorted A-Z + 1-tap filter pill + ♥ Favorites (US-0030, US-0049, US-0057)
  await page.getByRole("button", { name: /\+ Details/i }).first().click();
  await page.getByLabel("Watched with").fill("Zoe, Alice");
  await page.getByLabel("Tags", { exact: true }).fill("Thriller, Date Night");
  await page.getByRole("button", { name: /Save Details/i }).click();
  await expect(page.getByText("👤 Alice").first()).toBeVisible();
  await expect(page.getByText("#date-night").first()).toBeVisible();
  const sortedPills = await page.evaluate(() => {
    const card = document.querySelector("article.movie-card-visual");
    return {
      tags: Array.from(card?.querySelectorAll(".tag-pill") ?? []).map((e) => e.textContent?.trim()),
      companions: Array.from(card?.querySelectorAll(".companion-pill") ?? []).map((e) =>
        e.textContent?.trim(),
      ),
    };
  });
  expect(sortedPills.tags).toEqual(["#date-night", "#thriller"]);
  expect(sortedPills.companions).toEqual(["👤 Alice", "👤 Zoe"]);

  await page.getByRole("button", { name: /^Filters$/i }).click();
  await page.getByRole("button", { name: /👤 Alice \(1\)/i }).click();
  await page.getByRole("button", { name: "Home", exact: true }).click();
  await page.getByRole("button", { name: /Show Results/i }).click();
  await expect(page.getByText("Format: Home")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Arrival" })).toBeVisible();
  await page.getByRole("button", { name: /Clear filters/i }).click();

  await page.getByRole("button", { name: /Favorite Arrival/i }).click();
  await page.getByRole("button", { name: /♥ Favorites/i }).click();
  await expect(page.getByRole("heading", { name: "Arrival" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Dune: Part Two" })).toHaveCount(0);
  await page.getByRole("button", { name: /Clear filters/i }).click();
  await expectAccessible(page, "library with favorite toggle");

  // 4f. Desktop single-row toolbar alignment + View mode toggle (Poster <-> Feed) & mobile BottomNav
  await page.setViewportSize({ width: 1280, height: 800 });
  const libHeadingBox = await page.locator(".section-header .section-title").first().boundingBox();
  const libSortBox = await page.getByLabel("Sort by").boundingBox();
  expect(libHeadingBox).not.toBeNull();
  expect(libSortBox).not.toBeNull();
  expect(Math.abs(libHeadingBox!.y - libSortBox!.y)).toBeLessThan(24);

  await page.getByRole("button", { name: "Poster", exact: true }).click();
  await expect(page.locator(".poster-wall-grid")).toBeVisible();
  await expectAccessible(page, "poster wall view mode");
  await page.getByRole("button", { name: "Feed", exact: true }).click();

  await page.setViewportSize({ width: 390, height: 844 });
  const bottomNav = page.getByRole("navigation", { name: /Mobile navigation/i });
  await expect(bottomNav).toBeVisible();
  const box = await bottomNav.getByRole("button", { name: "Movies" }).boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  const noOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  );
  expect(noOverflow).toBe(true);
  await expectAccessible(page, "mobile 390x844 bottom nav");

  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(bottomNav).toBeHidden();
  await expectAccessible(page, "desktop 1440x900 layout");

  // 5. Analytics renders GitHub-style ActivityHeatmap, Rating Bell Curve, and Genre Breakdown radar chart
  await page.getByRole("navigation", { name: /Primary sections/i }).getByRole("button", { name: "Analytics" }).click();
  await expect(page.getByRole("group", { name: /Rolling year watch activity/i })).toBeVisible();
  await expect(page.getByText(/watch(?:es)? in the last year/i)).toBeVisible();
  await expect(page.locator(".bell-curve-line")).toBeVisible();
  await expect(page.locator(".bell-curve-halo")).toBeVisible();
  const bellGeometry = await page.evaluate(() => {
    const fills = Array.from(document.querySelectorAll<HTMLElement>(".bell-fill:not(.is-zero)"));
    const counts = Array.from(document.querySelectorAll<HTMLElement>(".bell-count"));
    const dots = Array.from(document.querySelectorAll<HTMLElement>(".bell-peak-dot"));
    const maxCountBottom = Math.max(...counts.map((el) => el.getBoundingClientRect().bottom));
    const minPlotTop = Math.min(
      ...fills.map((el) => el.getBoundingClientRect().top),
      ...dots.map((el) => el.getBoundingClientRect().top),
    );
    return {
      backgrounds: fills.map((el) => window.getComputedStyle(el).backgroundImage),
      dotCount: dots.length,
      maxCountBottom,
      minPlotTop,
    };
  });
  expect(bellGeometry.backgrounds.length).toBeGreaterThanOrEqual(2);
  expect(bellGeometry.dotCount).toBe(bellGeometry.backgrounds.length);
  expect(bellGeometry.maxCountBottom).toBeLessThanOrEqual(bellGeometry.minPlotTop + 1);
  for (const bg of bellGeometry.backgrounds) {
    expect(bg).not.toBe("none");
  }
  await expect(page.getByRole("heading", { name: "Genre Breakdown" })).toBeVisible();
  await page.getByRole("button", { name: "Average Rating" }).click();
  await expect(page.getByRole("button", { name: "Average Rating" })).toHaveAttribute("aria-pressed", "true");
  await expectAccessible(page, "analytics with activity heatmap and genre radar");

  // 5b. Analytics drill-down flyout & in-place MovieDetailDrawer push/pop (US-0052, US-0106)
  await page.locator(".genre-radar-labels .genre-radar-label.is-interactive").first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("button", { name: /Inspect films directed by Denis Villeneuve/i }).click();
  await expect(page.getByRole("dialog", { name: /Denis Villeneuve/i })).toBeVisible();
  await expectAccessible(page, "analytics drilldown flyout open");
  await page.getByRole("button", { name: /Inspect Dune: Part Two/i }).click();
  await expect(page.getByRole("button", { name: /← Back to Denis Villeneuve/i })).toBeVisible();
  await expect(page.locator(".drawer-backdrop")).toHaveCount(1);
  await page.getByRole("button", { name: /← Back to Denis Villeneuve/i }).click();
  await expect(page.getByRole("dialog", { name: /Denis Villeneuve/i })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // 6. Wrapped Year in Review borderless stage, terminal Replay, & taint-safe canvas PNG export (US-0032, US-0050)
  await page.getByRole("navigation", { name: /Primary sections/i }).getByRole("button", { name: "Wrapped" }).click();
  await expect(page.getByRole("region", { name: /Year in review story deck/i })).toBeVisible();
  await page.getByRole("button", { name: "All-Time" }).click();
  await expect(page.getByText(/2 Films/i)).toBeVisible();
  const stageCheck = await page.evaluate(() => {
    const card = document.querySelector(".wrapped-story-card");
    return {
      width: card?.getBoundingClientRect().width ?? 0,
      viewportWidth: document.documentElement.clientWidth,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });
  expect(stageCheck.width).toBeGreaterThanOrEqual(stageCheck.viewportWidth - 2);
  expect(stageCheck.overflow).toBe(false);
  await expect(page.getByRole("button", { name: "Previous slide" })).toHaveCount(0);
  const nextSlideBtn = page.getByRole("button", { name: "Next slide" });
  while (await nextSlideBtn.isVisible()) {
    await nextSlideBtn.click();
  }
  await expect(nextSlideBtn).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Replay/i })).toBeVisible();
  const firstBox = await page.locator(".wrapped-podium-slot.is-first").boundingBox();
  const secondBox = await page.locator(".wrapped-podium-slot:not(.is-first)").first().boundingBox();
  expect(firstBox).not.toBeNull();
  expect(secondBox).not.toBeNull();
  expect(firstBox!.y).toBeLessThan(secondBox!.y);
  await page.getByRole("button", { name: /Download Summary Card/i }).click();
  await expect(page.getByText("Summary card downloaded")).toBeVisible();
  await page.getByRole("button", { name: /Replay/i }).hover();
  await expectAccessible(page, "wrapped year in review");

  // 6b. Wrapped mobile 390x844 edge-tap zone stacking & tabIndex=-1 (US-0098)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: /Replay/i }).click();
  await expect(page.getByRole("button", { name: "Previous slide" })).toHaveCount(0);
  await expect(page.locator(".wrapped-tap-next")).toHaveAttribute("tabindex", "-1");
  await page.locator(".wrapped-tap-next").click();
  await expect(page.getByRole("button", { name: "Previous slide" })).toBeVisible();
});
