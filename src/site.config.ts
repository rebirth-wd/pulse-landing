/** Settings for the Pulse holding site. Copy lives in src/content/; brand tokens in src/styles/tokens.css. */
export const site = {
  /** Canonical origin, no trailing slash. */
  url: "https://pulse-landing.alexharris0079.workers.dev",
  name: "Rebirth Pulse",
  maker: "Rebirth Web Design",
  makerLocation: "Bundaberg, Queensland",
  /** Where Pulse is offered now (pulse-app D72): the Rebirth Web Design website. No trailing slash. */
  makerUrl: "https://rebirthwebdesign.com.au",
  /** The Pulse dashboard, where a client signs in. No trailing slash. */
  dashboardUrl: "https://pulse-app-dashboard.alexharris0079.workers.dev",
  /** Public contact address shown on the home page, in the footer and in the legal pages. Empty hides the mailto links. */
  contactEmail: "info@rebirthwebdesign.com.au",
} as const;

export const signInUrl = `${site.dashboardUrl}/`;
