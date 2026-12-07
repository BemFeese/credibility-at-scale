import type { Metadata } from "next";

import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section, SectionHead } from "@/components/ui/Section";
import { EnquiryForm } from "@/components/public/EnquiryForm";
import { NewsletterForm } from "@/components/public/NewsletterForm";
import { JsonLd } from "@/components/seo/JsonLd";
import { env } from "@/lib/config/env";
import { site } from "@/lib/config/site";
import { priorityAudiences } from "@/lib/content/public";
import { mailConfigured } from "@/lib/email/mailer";
import {
  getActivePublisher,
  getActiveRetailers,
  getSiteSettings,
} from "@/lib/content/repository";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "Buy / Contact",
  description:
    "Purchase routes and contact information for Credibility at Scale by Barth T. Feese.",
  path: "/buy-contact",
});

export default async function BuyContactPage() {
  const [retailers, publisher, settings] = await Promise.all([
    getActiveRetailers(),
    getActivePublisher(),
    getSiteSettings(),
  ]);
  const contactEmail = settings?.contactEmail ?? site.contactEmail;

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Buy / Contact", path: "/buy-contact" },
        ])}
      />
      <PageHeader
        eyebrow="Buy / Contact"
        title="Buy the Book"
        lead="Purchase links appear only after a destination has been verified. Until then, the routes below explain how the book will be made available, without asserting any retailer, publisher, price or availability."
      />

      <Section labelledBy="routes-h2">
        <Container>
          <SectionHead
            eyebrow="Purchase"
            title="How to obtain the book"
            id="routes-h2"
            intro="Three routes are planned. A link is published only once its destination has been checked and marked verified."
          />
          <div className="grid-cards grid-cards--three route-cards">
            <article className="content-card" id="online-retailers">
              <p className="eyebrow">Route 01</p>
              <h3>Online retailers</h3>
              {retailers.length === 0 ? (
                <>
                  <p>
                    Verified retailer listings will be published here when they
                    become available. No retailer, edition, price or delivery
                    claim is made in advance.
                  </p>
                  <p className="status-note">No verified listing yet</p>
                </>
              ) : (
                <ul className="purchase-links">
                  {retailers.map((retailer) => (
                    <li key={retailer.id}>
                      <a
                        className="link-arrow"
                        href={`/go/${retailer.id}`}
                        rel="nofollow noopener noreferrer"
                      >
                        {retailer.label}
                      </a>
                      <span className="caption">
                        {retailer.platform}
                        {retailer.format && retailer.format !== "other"
                          ? ` · ${retailer.format}`
                          : ""}
                        {retailer.region ? ` · ${retailer.region}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {retailers.length > 0 ? (
                <p className="caption">
                  Retailer links pass through this site so click counts can be
                  recorded. No personal profile is built.
                </p>
              ) : null}
            </article>
            <article className="content-card" id="publisher-distributors">
              <p className="eyebrow">Route 02</p>
              <h3>Publisher and distributors</h3>
              {publisher ? (
                <>
                  <p>
                    Publisher information has been confirmed and is published
                    below.
                  </p>
                  <a
                    className="link-arrow"
                    href={publisher.pageUrl}
                    rel="noopener noreferrer"
                  >
                    {publisher.name}
                  </a>
                </>
              ) : (
                <>
                  <p>
                    Publisher and distributor details will be published once the
                    publisher’s information is confirmed. No publishing
                    relationship is asserted on this website before then.
                  </p>
                  <p className="status-note">Awaiting publisher confirmation</p>
                </>
              )}
            </article>
            <article className="content-card" id="institutional-bulk">
              <p className="eyebrow">Route 03</p>
              <h3>Institutional and bulk orders</h3>
              <p>
                Institutions, programmes and course leaders can enquire about
                bulk orders, briefings and seminars using the contact address
                below. This route does not depend on a retail listing.
              </p>
              <a
                className="link-arrow"
                href={`mailto:${contactEmail}?subject=${encodeURIComponent(
                  "Credibility at Scale bulk order enquiry",
                )}`}
              >
                Prepare a bulk-order enquiry
              </a>
            </article>
          </div>
          {retailers.length === 0 && !publisher ? (
            <div className="empty-state mt-8">
              <h2>No purchase link is active yet</h2>
              <p>
                Retailer and publisher listings will appear only when confirmed.
                No price, edition, publication date or availability is asserted.
              </p>
            </div>
          ) : null}
        </Container>
      </Section>

      <Section variant="rule" id="institutional" labelledBy="contact-h2">
        <Container>
          <SectionHead
            eyebrow="Contact"
            title="Enquiries"
            id="contact-h2"
            intro="For enquiries about the book, institutional engagement, media or speaking."
          />
          <div className="contact-panel">
            <p className="eyebrow">Book enquiries</p>
            <a className="contact-email" href={`mailto:${contactEmail}`}>
              {contactEmail}
            </a>
            <p className="caption">
              Email address supplied in the developer requirements.
            </p>
          </div>
          <div className="enquiry-block mt-8">
            <h3 className="subsection-title">Send an enquiry</h3>
            <p className="measure">
              {env.previewReadOnly
                ? "This is a read-only preview, so the enquiry form is disabled. Please use the email address above."
                : "Use this form for general, institutional, media or speaking enquiries. The message is stored on this site so it can be reviewed; it is not sent onward automatically."}
            </p>
            {env.previewReadOnly ? (
              <p className="status-note">Preview mode — forms and administration are disabled.</p>
            ) : (
              <EnquiryForm />
            )}
          </div>
          {settings?.newsletterEnabled && mailConfigured() ? (
            <div className="enquiry-block mt-8">
              <h3 className="subsection-title">Book updates</h3>
              <p className="measure">
                Occasional updates about the book. You will receive a
                confirmation email first, and you can unsubscribe at any time.
              </p>
              <NewsletterForm />
            </div>
          ) : null}
          <h3 className="subsection-title">Institutional engagement</h3>
          <p className="measure">
            Requests can be made for an author presentation, institutional
            briefing, seminar or bulk-book enquiry. Select an audience below to
            prepare an email subject.
          </p>
          <div className="grid-cards grid-cards--two institutional-audiences">
            {priorityAudiences.map(([audience, proposition]) => (
              <article className="content-card" key={audience}>
                <h4>{audience}</h4>
                <p>{proposition}</p>
                <a
                  className="link-arrow"
                  href={`mailto:${contactEmail}?subject=${encodeURIComponent(
                    `Institutional enquiry: ${audience}`,
                  )}`}
                >
                  Prepare an enquiry
                </a>
              </article>
            ))}
          </div>
        </Container>
      </Section>

      <Section variant="tight" labelledBy="audience-h2">
        <Container>
          <SectionHead
            eyebrow="For readers and practitioners"
            title="A framework for development institutions"
            id="audience-h2"
            intro={`${site.name} is written for policymakers, development practitioners, researchers, development partners and financing institutions.`}
          />
          <div className="btn-row">
            <a className="btn btn--primary" href={`mailto:${contactEmail}`}>
              Make an enquiry
            </a>
          </div>
        </Container>
      </Section>
    </>
  );
}
