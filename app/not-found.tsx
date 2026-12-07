import Link from "next/link";

import { PublicShell } from "@/components/layout/PublicShell";
import { Container } from "@/components/ui/Container";
import { publicNav } from "@/lib/config/site";

export default function NotFound() {
  return (
    <PublicShell>
      <div className="page-head">
        <Container>
          <p className="eyebrow">404</p>
          <h1>Page not found</h1>
          <p className="lead">
            The page you requested does not exist or has not been published.
          </p>
        </Container>
      </div>

      <section className="section">
        <Container>
          <p className="prose">
            Use the sections below to continue. If you followed a link from
            another site, the destination may have moved or may never have been
            published.
          </p>
          <ul className="mt-6">
            {publicNav.map((item) => (
              <li key={item.href}>
                <Link href={item.href}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </PublicShell>
  );
}
