import type { Metadata } from "next";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { ShareLinks } from "@/components/public/ShareLinks";
import { Section, SectionHead } from "@/components/ui/Section";
import { JsonLd } from "@/components/seo/JsonLd";
import { site } from "@/lib/config/site";
import {
  bookContributions,
  broaderReadership,
  chapters as chapterOutline,
  propositionStages,
} from "@/lib/content/public";
import {
  getBookView,
  getPublishedChapterTitles,
} from "@/lib/content/repository";
import { bookJsonLd, breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const bookView = await getBookView();
  return pageMetadata({
    title: bookView.seoTitle ?? "The Book",
    description:
      bookView.seoDescription ??
      bookView.synopsis[0] ??
      `The Book section for ${site.name}: ${site.subtitle} by ${site.author}.`,
    path: "/book",
    type: "book",
    absoluteTitle: Boolean(bookView.seoTitle),
  });
}

export default async function BookPage() {
  const [bookView, publishedChapterTitles] = await Promise.all([
    getBookView(),
    getPublishedChapterTitles(),
  ]);
  const synopsis = bookView.synopsis;

  return (
    <>
      <JsonLd
        data={[
          bookJsonLd({
            title: bookView.title,
            subtitle: bookView.subtitle,
            description: synopsis[0] ?? site.description,
          }),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "The Book", path: "/book" },
          ]),
        ]}
      />
      <PageHeader
        eyebrow="The Book"
        title={bookView.title}
        lead={`${site.subtitle}. An institutional framework for understanding how development priorities become financeable investments and measurable development outcomes.`}
      />

      <Container>
        <ShareLinks
          path="/book"
          title={`${bookView.title}: ${bookView.subtitle}`}
        />
      </Container>

      <nav className="insights-subnav page-subnav" aria-label="On this page">
        <Container>
          <a href="#synopsis">Synopsis</a>
          <a href="#argument">Central argument</a>
          <a href="#contributions">Contributions</a>
          <a href="#book-insights">Book insights</a>
          <a href="#chapters">Chapter outline</a>
          <a href="#readership">Readership</a>
        </Container>
      </nav>

      <Section labelledBy="syn-h2" id="synopsis">
        <Container>
          <SectionHead
            eyebrow="Synopsis"
            title="The full synopsis"
            id="syn-h2"
            intro="The book examines the institutional conditions that determine whether development priorities can become credible investments and sustainable outcomes."
          />
          <div className="prose">
            {synopsis.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </Container>
      </Section>

      <Section variant="inverse" labelledBy="argument-h2" id="argument">
        <Container>
          <SectionHead
            eyebrow="The central argument"
            title="From development needs to sustained results"
            id="argument-h2"
            intro="Financing development at scale depends on institutional capacity to turn priorities into costed, prepared, credible and deliverable investments."
          />
          <ol className="sequence-list">
            {propositionStages.map((stage, index) => (
              <li key={stage.title}>
                <span className="sequence-number">0{index + 1}</span>
                <span className="sequence-body">
                  <strong>{stage.title}</strong>
                  <span>{stage.note}</span>
                </span>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section labelledBy="contributions-h2" id="contributions">
        <Container>
          <SectionHead
            eyebrow="What the book contributes"
            title="An institutional view of development finance"
            id="contributions-h2"
            intro="The book brings together development finance, institutional political economy, public investment management and system dynamics."
          />
          <div className="grid-cards grid-cards--two">
            {bookContributions.map(([title, text]) => (
              <article className="content-card" key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </Container>
      </Section>

      <Section variant="rule" labelledBy="book-insights-h2" id="book-insights">
        <Container>
          <SectionHead
            eyebrow="Book Insights & Frameworks"
            title="Go deeper into the argument"
            id="book-insights-h2"
            intro="Selected reading extracts, the proposed PCRG and FundMatch frameworks, and the system-dynamics methodology are presented together in Insights & Media."
          />
          <div className="grid-cards grid-cards--three">
            <article className="content-card">
              <p className="eyebrow">Selected Insights</p>
              <h3>Four ideas from the book</h3>
              <p>
                Short reading extracts on institutional credibility, project
                readiness and financing alignment.
              </p>
              <Link className="link-arrow" href="/insights#selected-insights">
                Read the selected insights
              </Link>
            </article>
            <article className="content-card">
              <p className="eyebrow">Institutional architecture</p>
              <h3>PCRG and FundMatch</h3>
              <p>
                The proposed readiness framework and financing interface, their
                four dimensions and five functions, and their limits.
              </p>
              <Link className="link-arrow" href="/insights#pcrg">
                Explore the frameworks
              </Link>
            </article>
            <article className="content-card">
              <p className="eyebrow">Methodology</p>
              <h3>System dynamics</h3>
              <p>
                The model structure, scenarios, applications and the
                limitations that qualify its findings.
              </p>
              <Link className="link-arrow" href="/insights#system-dynamics">
                Read about the methodology
              </Link>
            </article>
          </div>
        </Container>
      </Section>

      <Section labelledBy="ch-h2" id="chapters">
        <Container>
          <SectionHead
            eyebrow="Structure"
            title="Chapter outline"
            id="ch-h2"
            intro="The agreed architecture is organised in four parts, moving from foundations through institutional mechanisms and application to policy implications."
          />
          <div className="chapter-list">
            {chapterOutline.map((part, partIndex) => {
              const items = part.items
                .map((title, index) => ({
                  title,
                  number: part.start + index,
                }))
                .filter(
                  (item) =>
                    !publishedChapterTitles ||
                    publishedChapterTitles.has(item.title),
                );
              if (items.length === 0) return null;
              return (
                <section
                  className="chapter-part"
                  key={part.part}
                  aria-labelledby={`part-${partIndex}`}
                >
                  <div className="chapter-part-head">
                    <div>
                      <p className="eyebrow">{part.range}</p>
                      <h3 id={`part-${partIndex}`}>{part.part}</h3>
                    </div>
                    <p>{part.summary}</p>
                  </div>
                  <ol>
                    {items.map((item) => (
                      <li key={item.title}>
                        <span className="chapter-number">
                          {String(item.number).padStart(2, "0")}
                        </span>
                        <span>{item.title}</span>
                      </li>
                    ))}
                  </ol>
                </section>
              );
            })}
          </div>
          <div className="btn-row">
            <ButtonLink href="/buy-contact">Buy the Book</ButtonLink>
            <ButtonLink href="/author" variant="secondary">
              Meet the Author
            </ButtonLink>
          </div>
        </Container>
      </Section>

      <Section variant="rule" labelledBy="readership-h2" id="readership">
        <Container>
          <SectionHead
            eyebrow="Who the book is for"
            title="A framework for policy and practice"
            id="readership-h2"
            intro="Grounded in Nigeria’s development planning and public investment experience, the book addresses readers working across African economies and the Global South."
          />
          <ul className="audience-list">
            {broaderReadership.map((audience) => (
              <li key={audience}>{audience}</li>
            ))}
          </ul>
          <p className="measure mt-6">
            For institutional presentations, seminars, briefings or bulk-book
            enquiries,{" "}
            <a href={`mailto:${site.contactEmail}?subject=${encodeURIComponent("Credibility at Scale institutional enquiry")}`}>
              contact the author
            </a>
            .
          </p>
        </Container>
      </Section>
    </>
  );
}
