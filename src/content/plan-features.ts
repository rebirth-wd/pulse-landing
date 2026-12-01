// Written by scripts/fetch-plans.mjs when the site is deployed: which tools each plan includes right now, as set
// in the Pulse operator console (pulse-app D62). Do not edit by hand. The copy committed here is the default map,
// the same as PLANS in @rebirth-wd/shared (tests/plans.spec.ts checks it), so local builds and CI never need the API.
export const planFeatures = {
  free: ["analytics"],
  leads: ["analytics", "enquiries"],
  site: ["analytics", "enquiries", "content"],
  pro: ["analytics", "enquiries", "content", "ai"],
} as const;
