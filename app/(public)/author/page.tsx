import type { Metadata } from "next";
import Image from "next/image";

import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section, SectionHead } from "@/components/ui/Section";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  authorEducation,
  authorExperience,
} from "@/lib/content/public";
import { getAuthorView, getActiveSocialLinks } from "@/lib/content/repository";
import { breadcrumbJsonLd, pageMetadata, personJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const authorView = await getAuthorView();
  return pageMetadata({
    title: authorView.seoTitle ?? "The Author",
    description:
      authorView.seoDescription ??
      authorView.biography[0] ??
      `The Author section for ${authorView.name}.`,
    path: "/author",
    type: "profile",
    absoluteTitle: Boolean(authorView.seoTitle),
    image: {
      url: "/images/barth-t-feese.jpeg",
      width: 974,
      height: 649,
      alt: `Portrait of ${authorView.name}.`,
    },
  });
}

export default async function AuthorPage() {
  const [authorView, social] = await Promise.all([
    getAuthorView(),
    getActiveSocialLinks(),
  ]);

  return (
    <>
      <JsonLd
        data={[
          personJsonLd({
            name: authorView.name,
            description: authorView.biography[0] ?? "Author.",
            sameAs: social.map((link) => link.url),
          }),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "The Author", path: "/author" },
          ]),
        ]}
      />
      <PageHeader
        eyebrow="The Author"
        title={authorView.name}
        lead="A development policy researcher and practitioner working across development finance, public investment management, costing and institutional political economy."
      />

      <Section labelledBy="bio-h2">
        <Container>
          <div className="split">
            <figure className="author-portrait">
              <Image
                src="/images/barth-t-feese.jpeg"
                alt="Portrait of Barth T. Feese"
                width={974}
                height={649}
                sizes="(min-width: 1024px) 420px, 100vw"
                priority
              />
              <figcaption className="caption">
                Barth T. Feese. Author photograph as supplied.
              </figcaption>
            </figure>

            <div>
              <SectionHead
                eyebrow="Biography"
                title="Professional background"
                id="bio-h2"
              />
              <div className="prose">
                {authorView.biography.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
              {social.length > 0 ? (
                <section aria-labelledby="profiles-h2">
                  <h3 id="profiles-h2">Profiles</h3>
                  <ul className="social-links">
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
                </section>
              ) : null}
              <section className="author-details" aria-labelledby="experience-h2">
                <h3 id="experience-h2">Selected experience</h3>
                <ol className="experience-list">
                  {authorExperience.map(([period, organisation, detail]) => (
                    <li key={`${period}-${organisation}`}>
                      <span className="experience-period">{period}</span>
                      <div>
                        <h4>{organisation}</h4>
                        <p>{detail}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <h3>Education</h3>
                <ul className="education-list">
                  {authorEducation.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <h3>Areas of work</h3>
                <p>Development finance, public investment management, costing, institutional political economy, public financial management, policy analysis and system dynamics.</p>
              </section>
              <div className="btn-row mt-8">
                <ButtonLink href="/buy-contact">Enquire</ButtonLink>
                <ButtonLink href="/book" variant="secondary">
                  Explore the Book
                </ButtonLink>
              </div>
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
