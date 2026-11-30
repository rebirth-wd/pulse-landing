import { ChosenPlan, LIVE_MODULES, MODULE_KEYS, PLANS } from "@rebirth-wd/shared";
import { expect, test } from "@playwright/test";
import { modules, plans } from "../src/content/site";

// The plans on this page are typed by hand (src/content/site.ts). The dashboard's catalogue is the published
// @rebirth-wd/shared package, so these checks fail when the two disagree. Prices are not in that package (they are
// the pulse-app API var BILLING_PRICES_AUD), so the dollar amounts are not checked here.

test("plans match the dashboard's catalogue: ids, names, seats and what is on sale", () => {
  expect(plans.map((p) => p.id)).toEqual([...ChosenPlan.options]);
  for (const p of plans) {
    const real = PLANS[p.id];
    expect(p.name, p.id).toBe(real.name);
    expect(p.available, `${p.id} available`).toBe(real.available);
    expect(p.seats, `${p.id} seats`).toBe(real.seats === 1 ? "1 person" : `${real.seats} people`);
    if (real.sites > 1) expect(p.includes, `${p.id} websites`).toContain(`${real.sites} websites`);
  }
});

test("modules match the dashboard's, and none is shown as ready before the dashboard has it", () => {
  expect(modules.map((m) => m.key).sort()).toEqual([...MODULE_KEYS].sort());
  for (const m of modules) if (m.live) expect(LIVE_MODULES, m.key).toContain(m.key);
});
