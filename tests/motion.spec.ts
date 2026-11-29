import { expect, test } from "./fixtures";

test("reduced motion removes transitions and smooth scrolling", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  for (const sel of [".ds-button", ".ds-faq summary"]) {
    const dur = await page.locator(sel).first().evaluate((el, s) => getComputedStyle(el, s === ".ds-faq summary" ? "::after" : null).transitionDuration, sel);
    expect(dur.split(",").every((d) => parseFloat(d) === 0), sel).toBe(true);
  }
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe("auto");
});

test("motion is on without the reduced-motion preference", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const dur = await page.locator(".ds-button").first().evaluate((el) => getComputedStyle(el).transitionDuration);
  expect(dur.split(",").some((d) => parseFloat(d) > 0)).toBe(true);
});
