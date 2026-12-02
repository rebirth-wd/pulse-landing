import { expect, PAGES, test } from "./fixtures";
import { copy } from "../src/content/site";
import { site } from "../src/site.config";

for (const path of PAGES) {
  test(`${path} renders with one h1, meta, canonical and valid JSON-LD`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page).toHaveTitle(/Rebirth Pulse/);
    expect(await page.locator('meta[name="description"]').getAttribute("content")).toBeTruthy();
    expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toMatch(new RegExp(`${path.replace(/\//g, "\\/")}$`));
    expect(await page.locator('meta[property="og:image"]').getAttribute("content")).toMatch(/^https:\/\//);
    const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
    expect(ld["@graph"].some((t: { "@type": string }) => t["@type"] === "Organization")).toBe(true);
    expect(errors).toEqual([]);
  });
}

test("unknown URL serves the 404 page", async ({ page }) => {
  await page.goto("/404/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/moved or never existed/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
});

test("Pulse theme tokens and self-hosted fonts reach the page", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".ds-nav__actions .ds-button").last()).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(3, 6, 32)");
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check("702 40px 'Oxanium'"))).toBe(true);
});

test("the site sets no cookies and loads nothing from other origins", async ({ page, context }) => {
  const external: string[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith("http://localhost:4321") && !r.url().startsWith("data:")) external.push(r.url());
  });
  await page.goto("/");
  await page.goto("/privacy/");
  expect(external).toEqual([]);
  expect(await context.cookies()).toEqual([]);
});

test("no horizontal scroll at phone width", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of PAGES) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true);
  }
});

test("terms page is linked from the footer and carries the draft notice until legal review", async ({ page }) => {
  await page.goto("/");
  const link = page.locator(".ds-footer__legal").getByRole("link", { name: "Terms of service" });
  await expect(link).toHaveAttribute("href", "/terms/");
  await link.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Terms of service");
  await expect(page.locator("[data-legal-review]")).toContainText("Draft");
  await expect(page.getByRole("heading", { name: "Your rights under the Australian Consumer Law" })).toBeVisible();
  // Pulse comes with the website and takes no payment (pulse-app D72), so the terms no longer describe plans that renew.
  await expect(page.getByRole("heading", { name: "Fees and payment" })).toBeVisible();
  await expect(page.locator(".ds-prose")).toContainText("Pulse is included with your website");
  await expect(page.locator(".ds-prose")).not.toContainText(/Free plan|Stripe|renews each month/);
});

test("the home page is a holding page: Pulse comes with a Rebirth website, with nothing to buy or sign up for (pulse-app D72)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(copy.home.heading);
  const main = page.locator("main");
  await expect(main.locator("[data-maker]")).toHaveAttribute("href", site.makerUrl);
  await expect(main.getByRole("link", { name: "Client sign in" })).toHaveAttribute("href", `${site.dashboardUrl}/`);
  if (site.contactEmail) await expect(main.locator('[data-cta="home"]')).toHaveAttribute("href", `mailto:${site.contactEmail}`);
  // No prices, plans or sign-up anywhere on the site.
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.locator("body"), path).not.toContainText(/Start free|\$\d|Pricing|Choose a plan/);
    expect(await page.locator('a[href*="sign-up"]').count(), path).toBe(0);
  }
  await expect(page.locator("#pricing, [data-plan], form")).toHaveCount(0);
});

test("the privacy policy no longer names a payment provider, because Pulse takes no payment", async ({ page }) => {
  await page.goto("/privacy/");
  await expect(page.locator(".ds-prose")).not.toContainText("Stripe");
  await expect(page.locator(".ds-prose")).toContainText("Pulse never sees or stores card details");
});

test("the contact address is in the footer, the privacy policy and the terms", async ({ page }) => {
  test.skip(!site.contactEmail, "no contact address set");
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.locator("footer").getByRole("link", { name: site.contactEmail }), path).toHaveAttribute("href", `mailto:${site.contactEmail}`);
  }
  for (const path of ["/privacy/", "/terms/"]) {
    await page.goto(path);
    await expect(page.locator(".ds-prose").getByRole("link", { name: site.contactEmail }), path).toHaveAttribute("href", `mailto:${site.contactEmail}`);
  }
});
