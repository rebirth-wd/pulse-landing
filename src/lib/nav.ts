import { signInUrl, signUpUrl } from "../site.config";

/** In-page sections of the landing page, in order. */
export const primaryNav = [
  { href: "/#features", label: "Features" },
  { href: "/#how", label: "How it works" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
] as const;
export const ctaNav = { href: signUpUrl("free"), label: "Start free" } as const;
export const signInNav = { href: signInUrl, label: "Sign in" } as const;
