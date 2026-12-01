import { ChosenPlan, LIVE_MODULES, MODULE_KEYS, PLANS } from "@rebirth-wd/shared";
import { expect, test } from "@playwright/test";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { planFeatures } from "../src/content/plan-features";
import { includesFor, modules, planCopy, plans, plansNest } from "../src/content/site";
import { check, readPlans, refresh, render } from "../scripts/fetch-plans.mjs";

// The plans on this page are typed by hand (src/content/site.ts). The dashboard's catalogue is the published
// @rebirth-wd/shared package, so these checks fail when the two disagree. Prices are not in that package (they are
// the pulse-app API var BILLING_PRICES_AUD), so the dollar amounts are not checked here.
//
// Which tools each plan includes is set in the Pulse operator console (pulse-app D61). The deploy reads it from the
// Pulse API into src/content/plan-features.ts; the copy committed in this repo is the default map, checked below.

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

test("the committed plan features are the dashboard's defaults, and each plan's bullets are written for them", () => {
  for (const p of planCopy) {
    expect([...planFeatures[p.id]], p.id).toEqual([...PLANS[p.id].modules]);
    expect(p.defaultModules, `${p.id} defaultModules`).toEqual([...PLANS[p.id].modules]);
  }
  // With the defaults the page shows the hand-written bullets, unchanged.
  expect(plans.map((p) => p.includes)).toEqual(planCopy.map((p) => p.includes));
});

test("a plan the operator has changed lists its tools one by one, marks unbuilt ones and keeps its extras", () => {
  const live = (m: string) => m !== "ai" && m !== "analytics";
  const leads = planCopy.find((p) => p.id === "leads")!;
  const pro = planCopy.find((p) => p.id === "pro")!;
  expect(includesFor(leads, ["enquiries", "analytics"], live)).toEqual(leads.includes); // same tools, any order
  expect(includesFor(leads, ["ai", "enquiries"], live)).toEqual(["Enquiry form, lead inbox, alerts and follow-up reminders", "AI drafts for replies, posts and photo descriptions (coming soon)"]);
  expect(includesFor(leads, [], live)).toEqual(["Your Pulse account and dashboard"]);
  expect(includesFor(pro, ["enquiries", "content"], live)).toEqual(["Enquiry form, lead inbox, alerts and follow-up reminders", "Edit your gallery, products and blog", "2 websites"]);
  for (const b of includesFor(leads, ["ai", "enquiries"], live)) expect(b).not.toMatch(/^Everything in/);

  const ids = planCopy.map((p) => p.id);
  expect(plansNest(planFeatures, ids)).toBe(true);
  expect(plansNest({ ...planFeatures, site: ["analytics", "content"] }, ids)).toBe(false);
});

test.describe("scripts/fetch-plans.mjs", () => {
  const api = (modulesByPlan: Record<string, string[]>) => ({ plans: Object.entries(modulesByPlan).map(([id, m]) => ({ id, name: id, modules: m })), gst: false, liveModules: [] });
  const changed = { free: ["analytics", "enquiries"], leads: ["enquiries", "ai"], site: ["content", "analytics", "enquiries"], pro: ["analytics", "enquiries", "content", "ai"] };

  /** A local stand-in for the Pulse API and the live site. Nothing outside this machine is called. */
  async function serve(routes: Record<string, { status?: number; body: unknown }>) {
    const server = createServer((req, res) => {
      const r = routes[req.url ?? ""];
      res.writeHead(r?.status ?? (r ? 200 : 404), { "content-type": "application/json" });
      res.end(typeof r?.body === "string" ? r.body : JSON.stringify(r?.body ?? {}));
    });
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    return { url, close: () => new Promise((done) => server.close(done)) };
  }
  const tempFile = () => {
    const file = join(mkdtempSync(join(tmpdir(), "pulse-plans-")), "plan-features.ts");
    writeFileSync(file, "untouched");
    return file;
  };

  test("renders the committed file byte for byte from the default map", () => {
    expect(render(planFeatures)).toBe(readFileSync("src/content/plan-features.ts", "utf8"));
  });

  test("writes what the API says, in the one order, and reports a change against the live site", async () => {
    const s = await serve({ "/v1/plans": { body: api(changed) }, "/plan-features.json": { body: planFeatures } });
    const file = tempFile();
    const result = await refresh({ apiUrl: s.url, siteUrl: s.url, file });
    expect(result.source).toBe("api");
    expect(readFileSync(file, "utf8")).toBe(render({ ...changed, leads: ["enquiries", "ai"], site: ["analytics", "enquiries", "content"] }));
    expect(readFileSync(file, "utf8")).toContain('leads: ["enquiries", "ai"],');
    expect(await check({ apiUrl: s.url, siteUrl: s.url })).toBe("changed");
    await s.close();
  });

  test("reports no change when the live site already shows what the API says", async () => {
    const s = await serve({ "/v1/plans": { body: api(JSON.parse(JSON.stringify(planFeatures)) as Record<string, string[]>) }, "/plan-features.json": { body: planFeatures } });
    expect(await check({ apiUrl: s.url, siteUrl: s.url })).toBe("same");
    await s.close();
  });

  test("an API that is down or answers nonsense never resets the plans: it keeps the live site's, else the committed file", async () => {
    const down = await serve({ "/v1/plans": { status: 503, body: {} }, "/plan-features.json": { body: changed } });
    let file = tempFile();
    expect((await refresh({ apiUrl: down.url, siteUrl: down.url, file })).source).toBe("live");
    expect(readFileSync(file, "utf8")).toContain('free: ["analytics", "enquiries"],');
    expect(await check({ apiUrl: down.url, siteUrl: down.url })).toBe("same");
    await down.close();

    const junk = await serve({ "/v1/plans": { body: api({ free: ["analytics"], leads: ["drop table"], site: [], pro: [] }) } });
    file = tempFile();
    expect((await refresh({ apiUrl: junk.url, siteUrl: junk.url, file })).source).toBe("kept");
    expect(readFileSync(file, "utf8")).toBe("untouched");
    await junk.close();

    expect(readPlans({ plans: [{ id: "free", modules: ["analytics"] }] })).toBeNull(); // a plan is missing
    expect(readPlans("<html>")).toBeNull();
  });
});

test("the build publishes the plan features it was built with", async ({ request }) => {
  const res = await request.get("/plan-features.json");
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual(JSON.parse(JSON.stringify(planFeatures)));
});
