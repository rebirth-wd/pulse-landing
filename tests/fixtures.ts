import { test as base, expect } from "@playwright/test";

/** The dashboard origin (src/site.config.ts). Tests never load it: navigations to it are answered locally. */
export const DASHBOARD = "https://rebirth-pulse-dashboard.alexharris0079.workers.dev";

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route(`${DASHBOARD}/**`, (route) => route.fulfill({ contentType: "text/html", body: "<title>dashboard stub</title><h1>Dashboard stub</h1>" }));
    await use(page);
  },
});
export { expect };

export const PAGES = ["/", "/privacy/", "/terms/"];
