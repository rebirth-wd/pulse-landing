// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { site } from "./src/site.config.ts";

// D13: static output on Cloudflare Workers static assets. No Worker code: the page is all static files.
export default defineConfig({
  output: "static",
  site: site.url,
  trailingSlash: "always",
  build: { format: "directory", inlineStylesheets: "always" },
  integrations: [sitemap({ filter: (page) => !/\/404\/?$/.test(page) })],
});
