import AxeBuilder from "@axe-core/playwright";
import { expect, PAGES, test } from "./fixtures";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

for (const path of [...PAGES, "/404/"]) {
  test(`axe: no WCAG 2.2 AA violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(results.violations).toEqual([]);
  });
}

test("axe: open FAQ answers", async ({ page }) => {
  await page.goto("/");
  for (const d of await page.locator("details summary").all()) await d.click();
  expect((await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations).toEqual([]);
});

test("interactive targets are at least 24x24 px (WCAG 2.5.8)", async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    const small = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("a, button, input, select, textarea, summary")]
        .filter((el) => el.offsetParent !== null && !el.closest("p, li:not(.ds-dialog__list li), .ds-prose"))
        .map((el) => ({ el: el.outerHTML.slice(0, 80), r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.width > 0 && (r.width < 24 || r.height < 24))
        .map(({ el }) => el),
    );
    expect(small, path).toEqual([]);
  }
});

test("skip link is the first tab stop and moves focus to main", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});

test("the dashboard picture is one labelled image with nothing focusable inside", async ({ page }) => {
  await page.goto("/");
  const img = page.getByRole("img", { name: /Pulse dashboard with sample data/ });
  await expect(img).toBeVisible();
  await expect(img.locator("a, button, [tabindex]")).toHaveCount(0);
  await expect(page.locator(".preview figcaption")).toHaveText("Sample data, shown for illustration.");
});
