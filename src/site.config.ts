/** Settings for the Pulse marketing site. Copy lives in src/content/; brand tokens in src/styles/tokens.css. */
export const site = {
  /** Canonical origin, no trailing slash. */
  url: "https://pulse-landing.alexharris0079.workers.dev",
  name: "Rebirth Pulse",
  maker: "Rebirth Web Design",
  makerLocation: "Bundaberg, Queensland",
  /** The Pulse dashboard (sign in, sign up, plan choice). No trailing slash. */
  dashboardUrl: "https://pulse-app-dashboard.alexharris0079.workers.dev",
  /** The Pulse API. Read once per deploy by scripts/fetch-plans.mjs for what each plan includes; never by the page. */
  apiUrl: "https://pulse-app-api.alexharris0079.workers.dev",
  /** Public contact address shown in the footer and privacy policy. Empty hides the mailto links. */
  contactEmail: "info@rebirthwebdesign.com.au",
  /** True once Rebirth Web Design is GST-registered; changes the price note only (D40). */
  gst: false,
  /**
   * True once online payments are switched on in the dashboard (pulse-app `BILLING_MODE` is not "off").
   * While false, paid plans say that payments open soon and their buttons start a Free account.
   */
  paymentsOpen: false,
} as const;

/** Where "Start free" and the plan buttons go: dashboard sign-up, carrying the chosen plan. */
export const signUpUrl = (plan: string = "free") => `${site.dashboardUrl}/sign-up?plan=${plan}`;
export const signInUrl = `${site.dashboardUrl}/`;
