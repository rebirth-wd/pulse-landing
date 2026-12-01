#!/usr/bin/env node
/**
 * Keeps the plan cards in step with the Pulse operator console (pulse-app D62) with no hand edits.
 *
 *   node scripts/fetch-plans.mjs            read GET <apiUrl>/v1/plans and rewrite src/content/plan-features.ts
 *   node scripts/fetch-plans.mjs --check    print "changed" or "same": does the API differ from the live site's /plan-features.json?
 *
 * Run by the deploy workflow only. If the API cannot be read or answers something unexpected, the write falls back
 * to what the live site already shows, and failing that leaves the committed file alone: a deploy never fails, and
 * never goes back to the defaults, because the API was down for a minute.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const PLAN_IDS = ["free", "leads", "site", "pro"];
export const MODULES = ["analytics", "enquiries", "content", "ai"];

/** { free: [...], leads: [...], site: [...], pro: [...] } from the API's answer, or null if it is not what we expect. */
export function readPlans(body) {
  const list = body && Array.isArray(body.plans) ? body.plans : null;
  if (!list) return null;
  const out = {};
  for (const id of PLAN_IDS) {
    const plan = list.find((p) => p && p.id === id);
    if (!plan || !Array.isArray(plan.modules) || !plan.modules.every((m) => MODULES.includes(m))) return null;
    out[id] = MODULES.filter((m) => plan.modules.includes(m));
  }
  return out;
}

/** The same shape from the live site's /plan-features.json (already in our shape). */
export function readSnapshot(body) {
  return readPlans({ plans: PLAN_IDS.map((id) => ({ id, modules: body?.[id] })) });
}

export function render(features) {
  const lines = PLAN_IDS.map((id) => `  ${id}: [${features[id].map((m) => JSON.stringify(m)).join(", ")}],`);
  return `// Written by scripts/fetch-plans.mjs when the site is deployed: which tools each plan includes right now, as set
// in the Pulse operator console (pulse-app D62). Do not edit by hand. The copy committed here is the default map,
// the same as PLANS in @rebirth-wd/shared (tests/plans.spec.ts checks it), so local builds and CI never need the API.
export const planFeatures = {
${lines.join("\n")}
} as const;
`;
}

async function getJson(url, fetchImpl) {
  try {
    const res = await fetchImpl(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/** Where the answer came from: "api", "live" (the site as deployed now) or "kept" (file left as committed). */
export async function refresh({ apiUrl, siteUrl, file, fetchImpl = fetch }) {
  let features = readPlans(await getJson(`${apiUrl}/v1/plans`, fetchImpl));
  let source = "api";
  if (!features) {
    features = readSnapshot(await getJson(`${siteUrl}/plan-features.json`, fetchImpl));
    source = "live";
  }
  if (!features) return { source: "kept", features: null };
  writeFileSync(file, render(features));
  return { source, features };
}

/** "changed" when the API can be read and differs from what the live site shows. Anything unreadable is "same". */
export async function check({ apiUrl, siteUrl, fetchImpl = fetch }) {
  const api = readPlans(await getJson(`${apiUrl}/v1/plans`, fetchImpl));
  if (!api) return "same";
  const live = readSnapshot(await getJson(`${siteUrl}/plan-features.json`, fetchImpl));
  return live && JSON.stringify(live) === JSON.stringify(api) ? "same" : "changed";
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const config = readFileSync(new URL("../src/site.config.ts", import.meta.url), "utf8");
  const read = (key) => config.match(new RegExp(`\\b${key}: "(https://[^"]+)"`))?.[1];
  const apiUrl = process.env.PULSE_API_URL || read("apiUrl");
  const siteUrl = read("url");
  if (process.argv.includes("--check")) {
    console.log(await check({ apiUrl, siteUrl }));
  } else {
    const { source, features } = await refresh({ apiUrl, siteUrl, file: fileURLToPath(new URL("../src/content/plan-features.ts", import.meta.url)) });
    console.log(source === "api" ? "Plan features read from the Pulse API." : source === "live" ? "Pulse API not readable: kept what the live site shows." : "Pulse API and live site not readable: kept the committed plan features.");
    if (features) console.log(JSON.stringify(features));
  }
}
