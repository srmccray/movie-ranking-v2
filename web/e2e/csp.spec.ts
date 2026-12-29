import { expect, test } from "./test";

test.describe("Content-Security-Policy parity", () => {
  test("serves CSP header from infra/csp.json and boots without CSP violations", async ({ page }) => {
    const response = await page.goto("/");
    expect(response, "Root document should return a response").not.toBeNull();
    const header = response?.headers()["content-security-policy"] ?? "";
    expect(header).toContain("default-src 'self'");
    expect(header).toContain("object-src 'none'");
    expect(header).toContain("frame-ancestors 'none'");
    expect(header).toContain("img-src 'self' data: blob: https://image.tmdb.org");
    expect(header).not.toContain("'unsafe-inline'");
    expect(header).not.toContain("'unsafe-eval'");

    await expect(page.getByRole("heading", { name: "Movie Ranking" })).toBeVisible();
  });
});
