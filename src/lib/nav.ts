import { signInUrl, site } from "../site.config";

/** The one call to action (pulse-app D72): talk to Rebirth Web Design. An email link while there is an address, else the Rebirth site. */
export const ctaNav = { href: site.contactEmail ? `mailto:${site.contactEmail}` : site.makerUrl, label: "Get in touch" } as const;
export const signInNav = { href: signInUrl, label: "Client sign in" } as const;
