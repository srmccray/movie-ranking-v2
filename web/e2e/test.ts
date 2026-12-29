import { test as base, expect } from "@playwright/test";

export const test = base.extend<{ cspGuard: void }>({
  cspGuard: [
    async ({ page }, use) => {
      const violations: string[] = [];
      await page.addInitScript(() => {
        document.addEventListener("securitypolicyviolation", (event) => {
          (window as unknown as { __cspViolations?: string[] }).__cspViolations ??= [];
          (window as unknown as { __cspViolations: string[] }).__cspViolations.push(
            `${event.violatedDirective}: ${event.blockedURI || event.sample || "inline"}`
          );
        });
      });
      page.on("console", (msg) => {
        if (msg.type() === "error" && msg.text().toLowerCase().includes("content security policy")) {
          violations.push(msg.text());
        }
      });

      await use();

      const domViolations = await page
        .evaluate(() => (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? [])
        .catch(() => [] as string[]);
      expect(
        [...violations, ...domViolations],
        "Unexpected Content-Security-Policy violations during test"
      ).toEqual([]);
    },
    { auto: true }
  ]
});

export { expect };
