import { expect, test } from "./fixtures";
import { site } from "../src/site.config";

test("header: client sign-in and the one call to action", async ({ page, isMobile }) => {
  test.skip(isMobile, "the header's sign-in link is hidden on phones; the dock covers it");
  await page.goto("/");
  const header = page.locator("header.ds-nav");
  await expect(header.getByRole("link", { name: "Client sign in" })).toHaveAttribute("href", `${site.dashboardUrl}/`);
  await expect(header.locator('[data-cta="nav"]')).toHaveText("Get in touch");
});

test("mobile dock: client sign-in and get in touch", async ({ page, isMobile }) => {
  test.skip(!isMobile, "dock is phone-only");
  await page.goto("/");
  const dock = page.getByRole("navigation", { name: "Quick actions" });
  await expect(dock).toBeVisible();
  await expect(dock.getByRole("link", { name: "Client sign in" })).toHaveAttribute("href", `${site.dashboardUrl}/`);
  await expect(dock.locator('[data-cta="dock"]')).toHaveText("Get in touch");
});

test("client sign-in opens the dashboard", async ({ page }) => {
  await page.goto("/");
  await page.locator("main").getByRole("link", { name: "Client sign in" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard stub" })).toBeVisible();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the page works: every action is a plain link", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('[data-cta="home"]')).toHaveAttribute("href", /^(mailto:|https:)/);
  });
});
