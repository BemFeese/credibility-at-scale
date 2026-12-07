import Link from "next/link";

import { informationNav, publicNav, site } from "@/lib/config/site";
import type { PublicSocialLink } from "@/lib/content/repository";

type SiteFooterProps = {
  social?: PublicSocialLink[];
  contactEmail?: string;
};

export function SiteFooter({
  social = [],
  contactEmail = site.contactEmail,
}: SiteFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link className="wordmark" href="/">
              <span className="wordmark__title">{site.name}</span>
              <span className="wordmark__sub">{site.subtitle}</span>
            </Link>
            <p>
              An independent official website for the book by {site.author}.
              Institutional affiliations are described only as part of the
              author&rsquo;s professional background.
            </p>
          </div>

          <div>
            <h2>Sections</h2>
            <ul>
              {publicNav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2>Information</h2>
            <ul>
              {informationNav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>{item.label}</Link>
                </li>
              ))}
            </ul>
            {social.length > 0 ? (
              <ul className="social-links" aria-label="Social profiles">
                {social.map((link) => (
                  <li key={link.id}>
                    <a
                      href={link.url}
                      rel="me noopener noreferrer"
                      target="_blank"
                    >
                      {link.platform}
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="footer-note">
                Social profiles will be added when confirmed.
              </p>
            )}
            <p className="footer-contact">
              Book enquiries: <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
            </p>
          </div>
        </div>

        <div className="footer-bottom">
          <p>
            &copy; {year} {site.author}. All rights reserved.
          </p>
          <p>
            Publisher, retailer and edition details are published only after
            verification.
          </p>
        </div>
      </div>
    </footer>
  );
}
