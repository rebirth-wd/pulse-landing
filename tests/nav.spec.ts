import { expect, test } from "./fixtures";

test("nav links jump to their sections", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop nav links are hidden on phones; the dock covers them");
  await page.goto("/");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Pricing" }).click();
  await expect(page).toHaveURL(/#pricing$/);
  await expect(page.locator("#pricing-title")).toBeInViewport();
});

test("mobile dock opens the menu sheet and a link closes it", async ({ page, isMobile }) => {
  test.skip(!isMobile, "dock is phone-only");
  await page.goto("/");
  const dock = page.getByRole("navigation", { name: "Quick actions" });
  await expect(dock).toBeVisible();
  await dock.getByRole("button", { name: "Menu" }).click();
  const sheet = page.getByRole("dialog", { name: "Menu" });
  await expect(sheet).toBeVisible();
  await sheet.getByRole("link", { name: "Pricing" }).click();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/#pricing$/);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the page works: dock Menu jumps to the footer menu, plan links are plain links", async ({ page, isMobile }) => {
    await page.goto("/");
    await expect(page.locator('[data-cta="plan-free"]')).toHaveAttribute("href", /\/sign-up\?plan=free$/);
    test.skip(!isMobile, "dock is phone-only");
    await page.getByRole("navigation", { name: "Quick actions" }).getByRole("link", { name: "Menu" }).click();
    await expect(page).toHaveURL(/#site-menu$/);
    await expect(page.locator("#site-menu")).toBeInViewport();
  });
});
