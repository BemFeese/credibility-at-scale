import { env } from "@/lib/config/env";

/**
 * Link-based social sharing.
 *
 * No third-party script or tracking pixel is embedded. Each link opens the
 * network's own share dialog with the canonical page URL and title.
 */

export function ShareLinks({ path, title }: { path: string; title: string }) {
  const url = `${env.siteUrl}${path.startsWith("/") ? path : `/${path}`}`;
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  const targets = [
    {
      label: "Share on X",
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
    },
    {
      label: "Share on LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    },
    {
      label: "Share on Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    },
    {
      label: "Share by email",
      href: `mailto:?subject=${encodedTitle}&body=${encodedUrl}`,
    },
  ];

  return (
    <nav className="share-links" aria-label="Share this page">
      <span className="share-links__label">Share</span>
      <ul>
        {targets.map((target) => (
          <li key={target.label}>
            <a
              href={target.href}
              rel="noopener noreferrer"
              target={target.href.startsWith("mailto:") ? undefined : "_blank"}
            >
              {target.label.replace("Share ", "")}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
