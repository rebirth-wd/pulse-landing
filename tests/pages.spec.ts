import { expect, PAGES, test } from "./fixtures";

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

test("home publishes SoftwareApplication offers for plans on sale and FAQPage for every question", async ({ page }) => {
  await page.goto("/");
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
  const app = ld["@graph"].find((t: { "@type": string }) => t["@type"] === "SoftwareApplication");
  await expect(page.locator("[data-plan] a.ds-button")).toHaveCount(app.offers.length);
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
