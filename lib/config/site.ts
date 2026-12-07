/**
 * Public site constants.
 *
 * These values are structural (names, routes, labels) and contain no secrets.
 * Editorial copy that can change lives in the database; nothing here is a
 * substitute for approved content.
 */

export const site = {
  name: "Credibility at Scale",
  legalName: "Credibility at Scale",
  subtitle: "The Institutional Foundations of Development Finance",
  author: "Barth T. Feese",
  locale: "en-GB",
  description:
    "The official website for Credibility at Scale: The Institutional Foundations of Development Finance by Barth T. Feese.",
  contactEmail: "info@credibilityatscalebook.com",
} as const;

export type NavItem = {
  href: string;
  label: string;
  shortLabel?: string;
};

export const publicNav: readonly NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/book", label: "The Book" },
  { href: "/author", label: "The Author" },
  { href: "/insights", label: "Insights & Media" },
  { href: "/buy-contact", label: "Buy / Contact" },
] as const;

export const informationNav: readonly NavItem[] = [
  { href: "/buy-contact#institutional", label: "Institutional enquiries" },
  { href: "/insights#press-kit", label: "Press kit" },
  { href: "/privacy", label: "Privacy notice" },
] as const;

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  const base = href.split("#")[0] ?? href;
  return pathname === base || pathname.startsWith(`${base}/`);
}
