import Link from "next/link";

import { Container } from "@/components/ui/Container";
import { publicNav } from "@/lib/config/site";

/**
 * Not-found boundary for published insight routes.
 *
 * It sits inside the public route group, so the shared header and footer are
 * server-rendered around it and the response carries a real 404 status. The
 * copy distinguishes an unpublished or removed insight from a mistyped URL.
 */
export default function InsightNotFound() {
  return (
    <>
      <div className="page-head">
        <Container>
          <p className="eyebrow">404</p>
          <h1>Page not found</h1>
          <p className="lead">
            This insight does not exist or has not been published.
          </p>
        </Container>
      </div>

      <section className="section">
        <Container>
          <p className="prose">
            Only published insights appear on this site. If you followed a link
            from elsewhere, the item may have been unpublished, removed, or may
            never have existed at this address.
          </p>
          <ul className="mt-6">
            <li>
              <Link href="/insights">Return to Insights &amp; Media</Link>
            </li>
            {publicNav
              .filter((item) => item.href !== "/insights")
              .map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>{item.label}</Link>
                </li>
              ))}
          </ul>
        </Container>
      </section>
    </>
  );
}
