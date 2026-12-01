/**
 * All landing-page copy. Plans mirror the catalogue in pulse-app `packages/shared/src/plans.ts` (D32):
 * change the two together. `available: false` shows "Coming soon" and the button starts the Free plan instead.
 *
 * Which tools a plan includes is not typed here any more (pulse-app D61): the operator sets it in the Pulse
 * console and `plan-features.ts` carries it, refreshed from the Pulse API on every deploy. While a plan has its
 * default tools its hand-written bullets below are shown; once it differs, the bullets are built from its tools.
 */
import { planFeatures } from "./plan-features";

export type ModuleKey = "analytics" | "enquiries" | "content" | "ai";
const MODULE_ORDER: ModuleKey[] = ["analytics", "enquiries", "content", "ai"];

export const modules: { key: ModuleKey; name: string; text: string; points: string[]; live: boolean }[] = [
  {
    key: "analytics",
    name: "Website analytics",
    text: "See how many people visit, which pages they read and where they come from.",
    points: ["Visitors and page views by day", "Top pages, referrers, devices and countries", "No cookie banner needed on sites we host"],
    // Built in pulse-app (D37) but no analytics provider has credentials in production yet. Flip once one is live:
    // the Free plan, the hero and the "how it works" steps below then promise visitor statistics again (D53).
    live: false,
  },
  {
    key: "enquiries",
    name: "Enquiry tracker",
    text: "Every enquiry from your website lands in one inbox, with the pages the person read first.",
    points: ["Email alert the moment an enquiry arrives", "New, contacted, quoted, won: see where each lead is", "A nudge when a lead has waited 24 hours"],
    live: true,
  },
  {
    key: "content",
    name: "Site content",
    text: "Update your own gallery, products and blog posts without calling a developer.",
    points: ["Add photos to your gallery", "Keep product names, photos and prices current", "Write and publish blog posts"],
    live: true,
  },
  {
    key: "ai",
    name: "AI drafts",
    text: "A first draft when you're short on time. You always check it and press send.",
    points: ["Draft a reply to an enquiry", "Turn dot points into a blog post", "Describe photos for accessibility"],
    live: false,
  },
];

export type PlanId = "free" | "leads" | "site" | "pro";

export interface Plan {
  id: PlanId;
  name: string;
  /** Whole Australian dollars per month. */
  price: number;
  for: string;
  includes: string[];
  seats: string;
  available: boolean;
  recommended?: boolean;
}

/** A plan as typed here: its bullets are for `defaultModules`, the tools it has until the operator changes them. */
interface PlanCopy extends Plan {
  defaultModules: ModuleKey[];
  /** Bullets that are not about a tool (e.g. "2 websites"): kept when the bullets are built from the tools. */
  extras?: string[];
}

/** One bullet per tool, for a plan whose tools differ from its default. */
const MODULE_BULLETS: Record<ModuleKey, string> = {
  analytics: "Website analytics",
  enquiries: "Enquiry form, lead inbox, alerts and follow-up reminders",
  content: "Edit your gallery, products and blog",
  ai: "AI drafts for replies, posts and photo descriptions",
};

const inOrder = (ms: readonly string[]) => MODULE_ORDER.filter((m) => ms.includes(m));
const sameTools = (a: readonly string[], b: readonly string[]) => inOrder(a).join() === inOrder(b).join();

/** The bullets for a plan that includes `tools`: its own copy while they are its default, otherwise one per tool. */
export function includesFor(plan: PlanCopy, tools: readonly string[], live: (m: ModuleKey) => boolean): string[] {
  if (sameTools(tools, plan.defaultModules)) return plan.includes;
  const bullets = inOrder(tools).map((m) => (live(m) ? MODULE_BULLETS[m] : `${MODULE_BULLETS[m]} (coming soon)`));
  return [...(bullets.length ? bullets : ["Your Pulse account and dashboard"]), ...(plan.extras ?? [])];
}

/** True while each plan has every tool of the plan before it, so "includes the ones before it" is true. */
export function plansNest(features: Record<PlanId, readonly string[]>, order: readonly PlanId[]): boolean {
  return order.every((id, i) => i === 0 || features[order[i - 1]!].every((m) => features[id].includes(m)));
}

/** False while website analytics is "Coming soon": the page must not promise visitor statistics until it is on (D53). */
export const analyticsLive = modules.some((m) => m.key === "analytics" && m.live);

export const planCopy: PlanCopy[] = [
  {
    id: "free",
    name: "Free",
    price: 0,
    for: analyticsLive ? "See what your website is doing." : "Set up your account and look around.",
    includes: analyticsLive ? ["Website analytics"] : ["Your Pulse account and dashboard", "Website analytics when it arrives (coming soon)"],
    seats: "1 person",
    available: true,
    defaultModules: ["analytics"],
  },
  {
    id: "leads",
    name: "Leads",
    price: 29,
    for: "Never miss an enquiry again.",
    includes: ["Everything in Free", "Enquiry form for your website", "Lead inbox, alerts and follow-up reminders"],
    seats: "3 people",
    available: true,
    recommended: true,
    defaultModules: ["analytics", "enquiries"],
  },
  {
    id: "site",
    name: "Site",
    price: 59,
    for: "Keep your website up to date yourself.",
    includes: ["Everything in Leads", "Edit your gallery, products and blog"],
    seats: "5 people",
    available: true,
    defaultModules: ["analytics", "enquiries", "content"],
  },
  {
    id: "pro",
    name: "Pro",
    price: 99,
    for: "Let AI write the first draft.",
    includes: ["Everything in Site", "AI drafts for replies, posts and photo descriptions", "2 websites"],
    seats: "10 people",
    available: false,
    defaultModules: ["analytics", "enquiries", "content", "ai"],
    extras: ["2 websites"],
  },
];

const isLive = (m: ModuleKey) => modules.some((x) => x.key === m && x.live);

/** The plans as the page shows them: the copy above with the tools each plan includes right now. */
export const plans: Plan[] = planCopy.map((p) => ({
  id: p.id,
  name: p.name,
  price: p.price,
  for: p.for,
  includes: includesFor(p, planFeatures[p.id], isLive),
  seats: p.seats,
  available: p.available,
  ...(p.recommended ? { recommended: true } : {}),
}));

const nested = plansNest(
  planFeatures,
  planCopy.map((p) => p.id),
);

export const copy = {
  home: {
    title: "The back office for your website",
    description: analyticsLive
      ? "Rebirth Pulse shows who visits your website, catches every enquiry and lets you update your own content. Start free, no card needed."
      : "Rebirth Pulse catches every enquiry from your website and lets you update your own content. Start free, no card needed.",
    eyebrow: "For Australian small businesses",
    heading: ["Know what your website is", "doing for your business."],
    lead: analyticsLive
      ? "Pulse is the back office for your website. See your visitors, catch every enquiry and keep your content fresh, all in one place."
      : "Pulse is the back office for your website. Catch every enquiry and keep your content fresh, all in one place. Visitor statistics are coming soon.",
    cta: "Start free",
    ctaHint: "Free plan, no card needed.",
    trust: [
      { strong: "Free", text: "to start, no card" },
      { strong: "Sydney", text: "is where your data is stored" },
      { strong: "Cancel", text: "any time, yourself" },
    ],
  },
  features: { eyebrow: "What's inside", heading: "Four tools. One login.", lead: "Start with what you need. Add the rest when you're ready." },
  how: {
    eyebrow: "How it works",
    heading: "Up and running in a few minutes",
    steps: [
      { title: "Create your account", text: "Sign up with your email and name your business." },
      { title: "Choose a plan", text: "Start on Free. Move up or down whenever you like." },
      { title: "Connect your website", text: "Tell us your website address and we'll help you connect it." },
      { title: "Open your dashboard", text: `${analyticsLive ? "Your visitors and enquiries" : "Your enquiries"} show up in one place, on your phone or computer.` },
    ],
  },
  pricing: {
    eyebrow: "Pricing",
    heading: "Simple monthly pricing",
    lead: nested ? "Every plan includes the ones before it. No lock-in contract." : "Pick the plan with the tools you need. No lock-in contract.",
    /** Shown above the plans while `site.paymentsOpen` is false. */
    paymentsClosed: "Online payments aren't switched on yet, so every account starts on Free today. Nothing is charged.",
    paymentsClosedHint: "Payments open soon. Start free now and move up when they do.",
  },
  managed: {
    heading: "Want us to build and run your website too?",
    text: "Rebirth Web Design builds fast, accessible websites for small businesses. Clients on a retainer get every Pulse tool included.",
  },
  faq: {
    eyebrow: "Questions",
    heading: "Good to know",
    items: [
      { id: "free", q: "Is the Free plan really free?", a: "Yes. There is no card to enter and no trial that runs out. You can stay on Free for as long as you like." },
      { id: "website", q: "Does Pulse work with my existing website?", a: "The enquiry form works on any website that lets you add a short piece of code. If you're not sure, ask us and we'll check for you." },
      { id: "cancel", q: "Can I cancel or change plans?", a: "Yes. You change or cancel your plan yourself from the Plan page. A paid plan stays on until the end of the month you've paid for." },
      { id: "downgrade", q: "What happens to my enquiries if I go back to Free?", a: "They are kept. Your inbox opens again when you upgrade." },
      { id: "data", q: "Where is my data kept?", a: "Enquiries are stored in a database in Sydney. We never sell your data or your customers' details." },
      { id: "soon", q: "When do the 'coming soon' tools arrive?", a: "We don't promise dates. A plan is only sold once everything in it works. Until then you can start on a plan that's ready today." },
    ],
  },
  closing: { heading: analyticsLive ? "See what your website is doing" : "Get your website's back office ready", text: "Create a free account in a couple of minutes. No card needed." },
  notFound: { title: "Page not found", heading: "That page has moved or never existed", lead: "Head back to the home page to find what you need." },
  privacy: { title: "Privacy policy", description: "How Rebirth Pulse collects, uses and stores personal information." },
  terms: { title: "Terms of service", description: "The terms for using Rebirth Pulse: plans, payment, cancelling, your content and our responsibilities." },
};
