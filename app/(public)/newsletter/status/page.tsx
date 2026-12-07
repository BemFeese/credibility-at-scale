import type { Metadata } from "next";
import Link from "next/link";

import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";

export const metadata: Metadata = {
  title: "Newsletter status",
  robots: { index: false, follow: false },
  alternates: { canonical: "/newsletter/status" },
};

const COPY: Record<string, { title: string; body: string }> = {
  confirmed: {
    title: "Your subscription is confirmed",
    body: "Thank you. You will receive occasional updates about the book. Every message includes a way to unsubscribe.",
  },
  unsubscribed: {
    title: "You have been removed",
    body: "Your address will no longer receive book updates. You can subscribe again at any time.",
  },
  expired: {
    title: "This link has expired",
    body: "Confirmation links are valid for seven days. Please subscribe again to receive a new link.",
  },
  invalid: {
    title: "This link is not valid",
    body: "The link may already have been used, or it may have been copied incorrectly. No change was made.",
  },
};

export default async function NewsletterStatusPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  const { state } = await searchParams;
  const copy = (state ? COPY[state] : undefined) ?? COPY.invalid!;

  return (
    <>
      <PageHeader eyebrow="Book updates" title={copy.title} />
      <Section labelledBy="newsletter-status-h2">
        <Container>
          <h2 id="newsletter-status-h2" className="visually-hidden">
            Newsletter status
          </h2>
          <p className="measure">{copy.body}</p>
          <p className="measure mt-6">
            <Link className="link-arrow" href="/buy-contact">
              Return to Buy / Contact
            </Link>
          </p>
        </Container>
      </Section>
    </>
  );
}
