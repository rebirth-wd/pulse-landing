# pulse-landing

Retired marketing site for [Rebirth Pulse](https://github.com/rebirth-wd/pulse-app). Pulse is no longer sold on its own (pulse-app D72): it comes with every website Rebirth Web Design builds. The home page is a short holding page that points to Rebirth Web Design; `/privacy/` and `/terms/` stay because the Pulse dashboard and client sites link to them. Astro 7 on Cloudflare Workers static assets, styled with `@rebirth-wd/design-system`.

```
npm ci
npm run dev      # localhost:4321
npm test         # Playwright (pages, accessibility, motion, navigation)
```

See [CLAUDE.md](./CLAUDE.md) for the rules it follows and what has to happen before the site can be deleted.
