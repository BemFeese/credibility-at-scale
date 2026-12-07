import { env } from "@/lib/config/env";
import { site } from "@/lib/config/site";

/**
 * RFC 9116 security contact.
 *
 * The contact address is the supplied public address; no security-specific
 * mailbox is invented. `Expires` is refreshed on each deployment.
 */
export const dynamic = "force-static";

export function GET() {
  const expires = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
  const body = [
    `Contact: mailto:${site.contactEmail}`,
    `Expires: ${expires}`,
    "Preferred-Languages: en",
    `Canonical: ${env.siteUrl}/.well-known/security.txt`,
    `Policy: ${env.siteUrl}/privacy`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
