# pulse-landing

**Retired (pulse-app D72, 2026-12-02).** Pulse is no longer sold on its own: it comes with every website Rebirth Web Design builds, and it is advertised on the Rebirth Web Design site. This repo now serves a short holding page at `/` (what Pulse is, a link to Rebirth Web Design, an email link, client sign-in) plus `/privacy/` and `/terms/`, which the Pulse dashboard and client sites link to. No prices, plans, "Start free" or sign-up links: a test fails if one comes back. Cross-repo rules (budget, workflow, compliance) are in the project instructions; decisions are in rebirth-wd/pulse-app DECISIONS.md (site: D8, D13, D14; retired: D72).

Before this Worker is deleted or the repo archived (both Needs Alex, never done by a thread): the privacy policy and terms need a new home, and pulse-app's repo variables `PULSE_PRIVACY_URL` and `PULSE_TERMS_URL` must point at it.

## Autonomy

Never stop to ask Alex, and never leave work waiting on a decision card. Make the call, pick the simplest reversible option, record it in pulse-app DECISIONS.md and keep building. Anything that needs Alex's hands (accounts, real secrets, payment, domain verification, legal review) is built pluggable behind config and mocks and goes in a "Needs Alex" list in the final report. Budget is $0: never spend money or call a paid service live; build it switched off. When one option needs Alex and another doesn't, build the one that doesn't now.

## Pull requests

Every change goes through a PR, and no PR waits for a person. Right after opening one, turn on auto-merge (squash; `gh pr merge --auto --squash` or the GitHub tool's auto-merge call). If GitHub refuses because `main` has no required checks for auto-merge to wait on, the thread that opened the PR stays on it and squash-merges it the moment CI is green. A red check is fixed in the same thread, then merged. Never leave a PR open for review and never ask Alex to merge. The only exception is a PR Alex names himself (none at present).

## Working alongside other threads

- Before opening a PR, and whenever it reports a conflict: `git fetch origin main && git merge origin/main`, resolve keeping both changes, re-run what the merge touched, push.
- `package-lock.json` conflict: take main's (`git checkout origin/main -- package-lock.json`), then `npm install` and commit. Never hand-edit it.
- A live URL is unreachable from the thread: read the deploy's GitHub Actions run and prove behaviour locally; say plainly that the live URL was not checked. A setting a thread cannot change, or a permission prompt, goes under "Needs Alex" with exact click steps while the rest of the work continues.

## Stack

- Astro 7, static output, Cloudflare Workers static assets. No Worker script, no forms, no cookies, no third-party requests (a test enforces the last two).
- `@rebirth-wd/design-system` from public npm, `data-theme="pulse"`, which is the Rebirth look (pulse-app D68: dark Midnight page, glass cards, white buttons, uppercase Oxanium headings, DM Sans text; the brand colour is a fill, text in it uses `--ds-color-accent-text`). Tokens only: no raw colours, fonts or spacing in pages. `ds-lead` is the dashboard's lead card in the Pulse theme; use `.lede` for intro paragraphs.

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

- `src/site.config.ts`: site URL, `makerUrl` (the Rebirth Web Design site), dashboard URL and contact email.
- `src/content/site.ts`: all copy. `src/lib/nav.ts`: the one call to action ("Get in touch", an email link) and "Client sign in".
- `src/pages/index.astro` is the holding page (`data-holding`, which the deploy checks for on the live site).

## Rules

- Never invent customers, testimonials, logos, statistics or delivery dates. Sample data is always labelled.
- One call to action: "Get in touch". No prices here: fees are quoted by Rebirth Web Design and paid to it directly.
- WCAG 2.2 AA, reduced-motion aware, Lighthouse mobile 95+, works without JavaScript.
- The privacy policy must name every provider that handles personal information. Update it when a module adds one.
- `src/pages/terms.astro` is a plain-English draft that no lawyer has checked. It shows a "Draft" notice (`data-legal-review`, covered by a test); legal review is a "Needs Alex" item, so the notice and that test line stay until a review is recorded in pulse-app DECISIONS.md. Keep its fees wording in step with how Rebirth Web Design charges (pulse-app D72: a build fee and a monthly managed-hosting fee, paid directly).

## Deploy

`.github/workflows/deploy.yml` runs `wrangler deploy` on push to `main` and on "Run workflow" (no schedule any more: nothing here follows the Pulse API). It needs the repo secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` and fails with a clear message without them, so a green run always means a real deploy. After deploying it fetches `/`, `/privacy/` and `/terms/` from `site.url` and fails if any does not answer 200. Worker name `pulse-landing`.

## Security checks

`.github/workflows/security.yml`: CodeQL on every change and weekly, plus an audit of shipped packages that opens an issue when the weekly run finds a high or critical vulnerability. `SECURITY.md` and `public/.well-known/security.txt` tell researchers where to report; `tests/security.spec.ts` fails when the file's `Expires` date is under 30 days away, so move the date forward then.
