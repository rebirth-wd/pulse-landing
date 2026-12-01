import { expect, PAGES, test } from "./fixtures";
import { analyticsLive, plans } from "../src/content/site";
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

test("home publishes SoftwareApplication offers for plans that can be had today and FAQPage for every question", async ({ page }) => {
  await page.goto("/");
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
  const app = ld["@graph"].find((t: { "@type": string }) => t["@type"] === "SoftwareApplication");
  // An offer is a plan a person can get right now: on sale, and free or payable (D53).
  const obtainable = plans.filter((p) => p.available && (p.price === 0 || site.paymentsOpen));
  expect(app.offers.map((o: { name: string }) => o.name)).toEqual(obtainable.map((p) => p.name));
  const faq = ld["@graph"].find((t: { "@type": string }) => t["@type"] === "FAQPage");
  await expect(page.locator(".ds-faq details")).toHaveCount(faq.mainEntity.length);
});

test("unknown URL serves the 404 page", async ({ page }) => {
  await page.goto("/404/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/moved or never existed/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
});

test("Pulse theme tokens and self-hosted fonts reach the page", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".ds-nav__actions .ds-button").last()).toHaveCSS("background-color", "rgb(79, 51, 163)");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(245, 244, 250)");
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check("800 40px 'Bricolage Grotesque'"))).toBe(true);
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
  await expect(page.locator(".ds-prose")).toContainText("renews each month until you cancel");
});

test("modules and plans that have shipped are not marked Coming soon", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('#pricing [data-plan="site"]').getByText("Coming soon")).toHaveCount(0);
  await expect(page.locator('[data-cta="plan-site"]')).toBeVisible();
  await expect(page.locator('#pricing [data-plan="pro"]').getByText("Coming soon")).toHaveCount(1);
});

test("visitor statistics are only promised while website analytics is on", async ({ page }) => {
  await page.goto("/");
  const free = page.locator('#pricing [data-plan="free"]');
  const soon = page.locator('[data-module="analytics"]').getByText("Coming soon");
  if (analyticsLive) {
    await expect(soon).toHaveCount(0);
    await expect(free).toContainText("Website analytics");
  } else {
    await expect(soon).toHaveCount(1);
    await expect(free).toContainText("coming soon");
    await expect(page.locator(".hero")).not.toContainText(/see your visitors/i);
    await expect(page.locator(".hero")).toContainText("Visitor statistics are coming soon");
    expect(await page.locator('meta[name="description"]').getAttribute("content")).not.toMatch(/who visits/i);
  }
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
