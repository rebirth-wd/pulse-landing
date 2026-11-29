# pulse-site

Marketing landing page for Rebirth Pulse. One job: get a small business to press "Start free" and land in the dashboard's sign-up with a plan chosen. Cross-repo rules (budget, workflow, compliance) are in the project instructions; decisions are in rebirth-wd/rebirth-pulse DECISIONS.md (site: D8, D13, D14; plans: D32-D36).

## Stack

- Astro 7, static output, Cloudflare Workers static assets. No Worker script, no forms, no cookies, no third-party requests (a test enforces the last two).
- `@rebirth-wd/design-system` from public npm, `data-theme="pulse"`. Tokens only: no raw colours, fonts or spacing in pages. `ds-lead` is the dashboard's lead card in the Pulse theme; use `.lede` for intro paragraphs.

## Commands

```
npm ci               # npm only. Node 22.23.4+, CI uses 24
npm run dev          # localhost:4321
npm run build && npm run preview -- --ignore-lock
npm run lint
npm run typecheck    # astro check
npm test             # Playwright: builds, serves astro preview on :4321, runs tests/
npm run lighthouse   # against a running preview; CI fails under 95 in any category
```

Playwright is pinned to `1.63.0` (with an `overrides` entry for `playwright-core`) to match the Chromium preinstalled in cloud threads. Never run `playwright install` in a cloud thread.

## Where things live

- `src/site.config.ts`: site URL, dashboard URL, contact email, GST flag. `signUpUrl(plan)` builds every call-to-action link: `<dashboard>/sign-up?plan=<id>`. The dashboard reads `plan` and shows its plan step.
- `src/content/site.ts`: all copy, the four modules and the four plans. Plans mirror `packages/shared/src/plans.ts` in rebirth-pulse; change both together. A module with `live: false` or a plan with `available: false` shows "Coming soon" and the plan gets no buy button. Flip them only when the module has shipped in rebirth-pulse.
- `src/components/DashboardPreview.astro`: an illustration built from dashboard classes, with sample data and a visible "Sample data" caption.

## Rules

- Never invent customers, testimonials, logos, statistics or delivery dates. Sample data is always labelled.
- One call to action: "Start free". Prices are shown in full with currency, GST position and renewal terms (ACL).
- WCAG 2.2 AA, reduced-motion aware, Lighthouse mobile 95+, works without JavaScript.
- The privacy policy must name every provider that handles personal information. Update it when a module adds one.
- `src/pages/terms.astro` is a plain-English draft that no lawyer has checked. It shows a "Draft" notice (`data-legal-review`, covered by a test); remove the notice and that test line only after Alex confirms a legal review. Keep its plan, renewal and cancelling wording in step with the pricing note and FAQ.

## Deploy

`.github/workflows/deploy.yml` runs `wrangler deploy` on push to `main` and on "Run workflow". It needs the repo secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` and skips with a warning without them. Worker name `rebirth-pulse-site`.
