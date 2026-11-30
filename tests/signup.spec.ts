import { DASHBOARD, expect, test } from "./fixtures";
import { site } from "../src/site.config";

// The flow under test: Get started -> dashboard sign-up carrying the chosen plan. The dashboard itself is a stub here;
// its plan step is tested in pulse-app (apps/api/e2e).

test("every Start free button goes to dashboard sign-up on the Free plan", async ({ page }) => {
  await page.goto("/");
  const ctas = page.locator('[data-cta]:not([data-cta^="plan-"])');
  expect(await ctas.count()).toBeGreaterThanOrEqual(4);
  for (const a of await ctas.all()) expect(await a.getAttribute("href")).toBe(`${DASHBOARD}/sign-up?plan=free`);
});

test("the hero button opens dashboard sign-up", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-cta="hero"]').click();
  await expect(page).toHaveURL(`${DASHBOARD}/sign-up?plan=free`);
});

test("pricing shows four plans; plans on sale link to sign-up with their id", async ({ page }) => {
  await page.goto("/");
  const cards = page.locator("#pricing [data-plan]");
  await expect(cards).toHaveCount(4);
  await expect(cards.nth(0)).toContainText("$0");
  await expect(cards.nth(1)).toContainText("$29");
  await expect(cards.nth(2)).toContainText("$59");
  await expect(cards.nth(3)).toContainText("$99");
  for (const card of await cards.all()) {
    const id = await card.getAttribute("data-plan");
    // The plan's own "Coming soon" badge, not any mention of the words in the list of what a plan includes.
    const soon = (await card.locator(".plan__head .ds-badge", { hasText: "Coming soon" }).count()) > 0;
    const button = card.locator("a.ds-button");
    if (soon) await expect(button).toHaveCount(0);
    else await expect(button).toHaveAttribute("href", `${DASHBOARD}/sign-up?plan=${id}`);
  }
  await page.locator('[data-cta="plan-leads"]').click();
  await expect(page).toHaveURL(`${DASHBOARD}/sign-up?plan=leads`);
});

test("Sign in goes to the dashboard", async ({ page, isMobile }) => {
  await page.goto("/");
  const link = isMobile ? page.getByRole("navigation", { name: "Quick actions" }).getByRole("link", { name: "Sign in" }) : page.locator(".nav-signin");
  await expect(link).toHaveAttribute("href", `${DASHBOARD}/`);
});

test("pricing states currency, GST position and renewal", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".pricing-note")).toContainText("Australian dollars");
  await expect(page.locator(".pricing-note")).toContainText(/GST/);
  await expect(page.locator(".pricing-note")).toContainText("renew monthly until you cancel");
});

test("while payments are off, the pricing section says so and paid plans start a Free account", async ({ page }) => {
  await page.goto("/");
  const notice = page.locator("#pricing p[data-payments-closed].ds-alert");
  const paid = page.locator('#pricing [data-plan]:not([data-plan="free"])').filter({ has: page.locator("a.ds-button") });
  expect(await paid.count()).toBeGreaterThan(0);
  for (const card of await paid.all()) {
    const name = await card.locator("h3").textContent();
    if (site.paymentsOpen) {
      await expect(card.locator("a.ds-button")).toHaveText(`Choose ${name}`);
      await expect(card.locator("[data-payments-closed]")).toHaveCount(0);
    } else {
      await expect(card.locator("a.ds-button")).toHaveText("Start free");
      await expect(card.locator("[data-payments-closed]")).toContainText("Payments open soon");
    }
  }
  if (site.paymentsOpen) await expect(notice).toHaveCount(0);
  else await expect(notice).toContainText("Nothing is charged");
});
