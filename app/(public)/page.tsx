import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { CoverImage } from "@/components/ui/CoverImage";
import { Section, SectionHead } from "@/components/ui/Section";
import { JsonLd } from "@/components/seo/JsonLd";
import { site } from "@/lib/config/site";
import { priorityAudiences, propositionStages } from "@/lib/content/public";
import { getPublishedInsights } from "@/lib/content/repository";
import { pageMetadata, websiteJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: `${site.name} — ${site.author}`,
  description: site.description,
  path: "/",
  absoluteTitle: true,
});

export default async function HomePage() {
  const latestInsights = await getPublishedInsights(3);

  return (
    <>
      <JsonLd data={websiteJsonLd()} />
      <section className="hero" aria-labelledby="home-h1">
        <Container className="hero-grid">
          <div>
            <p className="hero-kicker">
              <span>{site.author}</span>
              <span className="dot" aria-hidden="true" />
              <span>Development finance &amp; institutional reform</span>
            </p>
            <h1 id="home-h1">
              Why do development priorities fail to translate into development
              results?
            </h1>
            <p className="hero__lead">
              The ability to finance development at scale depends not simply on
              the availability of financial resources, but on the institutional
              credibility required to convert development needs into costed,
              prepared, financeable and deliverable investments.
            </p>
            <div className="hero__book">
              <p className="hero__book-title">
                {site.name}: {site.subtitle}
                <span>
                  A development finance and institutional reform contribution,
                  with Nigeria as an important analytical and empirical context.
                </span>
              </p>
              <p className="hero__book-author">{site.author}</p>
            </div>
            <div className="btn-row">
              <ButtonLink href="/buy-contact">Buy the Book</ButtonLink>
              <ButtonLink href="/book" variant="secondary">
                Explore the Book
              </ButtonLink>
              <ButtonLink href="/author" variant="text">
                Meet the Author
              </ButtonLink>
            </div>
          </div>

          <figure className="hero__cover">
            <CoverImage priority />
            <figcaption className="caption">
              Official cover artwork as supplied. Publisher details are not
              asserted on this website until confirmed.
            </figcaption>
          </figure>
        </Container>
      </section>

      <Section variant="inverse" labelledBy="sequence-h2">
        <Container>
          <SectionHead
            eyebrow="The governing proposition"
            title="From priorities to development results"
            id="sequence-h2"
            intro="Development financing at scale depends on the institutions that connect planning, investment readiness, finance and delivery."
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
          <p className="sequence-caption">
            Stronger institutions · More effective financing · Better
            investment delivery · Sustainable development outcomes
          </p>
          <p className="sequence-link">
            <Link href="/book#argument">Read the full argument</Link>
          </p>
        </Container>
      </Section>

      <Section variant="rule" labelledBy="syn-h2">
        <Container>
          <SectionHead
            eyebrow="The argument at a glance"
            title="The book’s visual synopsis"
            id="syn-h2"
            intro="The book’s central argument connects institutional readiness with the ability to finance and deliver development priorities at scale."
          />
          <figure className="visual-synopsis">
            <a
              href="/images/visual-synopsis.png"
              aria-label="Open the full-size visual synopsis (PNG image)"
            >
              <Image
                src="/images/visual-synopsis.png"
                alt="Poster-style visual synopsis of Credibility at Scale, showing the development finance challenge, the sequence from costing to development results, PCRG and FundMatch, and institutional learning."
                width={612}
                height={792}
                sizes="(min-width: 1024px) 612px, calc(100vw - 40px)"
              />
            </a>
            <figcaption className="caption">
              Book front matter visual synopsis supplied by the author.{" "}
              <a href="/images/visual-synopsis.png">
                View the full-size synopsis
              </a>
              .
            </figcaption>
          </figure>
          <details className="visual-synopsis-details">
            <summary>Read a text summary of the visual synopsis</summary>
            <div className="prose">
              <p>
                The book’s proposition follows five stages: costing development
                priorities, strengthening project readiness, building
                institutional credibility, aligning financing at scale, and
                achieving development results.
              </p>
              <p>
                PCRG brings planning, costing, resource mobilisation and
                governance into a proposed project-readiness framework.
                FundMatch is a proposed financing interface for connecting
                credible investment opportunities with aligned sources and
                instruments. Institutional learning, system dynamics, political
                economy and policy adaptation shape how credibility evolves
                over time.
              </p>
            </div>
          </details>
        </Container>
      </Section>

      <Section labelledBy="framework-h2">
        <Container>
          <SectionHead
            eyebrow="Institutional architecture"
            title="Readiness and financing alignment"
            id="framework-h2"
            intro="Two proposed, complementary mechanisms connect development priorities with credible investment and appropriately aligned finance."
          />
          <div className="grid-cards grid-cards--two">
            <article className="content-card">
              <p className="eyebrow">Project preparation</p>
              <h3>Project Costing and Readiness Gate</h3>
              <p>
                PCRG examines planning, costing, resource mobilisation and
                governance to strengthen project readiness.
              </p>
              <Link className="link-arrow" href="/insights#pcrg">
                Explore PCRG
              </Link>
            </article>
            <article className="content-card">
              <p className="eyebrow">Financing interface</p>
              <h3>FundMatch</h3>
              <p>
                FundMatch is a proposed Policy-Tech interface for connecting
                credible investment opportunities with aligned financing
                sources and instruments.
              </p>
              <Link className="link-arrow" href="/insights#fundmatch">
                Explore FundMatch
              </Link>
            </article>
          </div>
        </Container>
      </Section>

      <Section variant="rule" labelledBy="audiences-h2">
        <Container>
          <SectionHead
            eyebrow="Who the book is for"
            title="A book for the development community"
            id="audiences-h2"
            intro="The book speaks to institutions and people working to connect development priorities with credible investment and financing."
          />
          <div className="grid-cards grid-cards--three audience-cards">
            {priorityAudiences.map(([title, proposition]) => (
              <article className="content-card" key={title}>
                <h3>{title}</h3>
                <p>{proposition}</p>
              </article>
            ))}
          </div>
          <div className="continue-grid">
            <Link className="continue-card" href="/book">
              <span className="eyebrow">Read</span>
              <strong>Explore the book</strong>
              <span>Synopsis, argument and chapter outline</span>
            </Link>
            <Link className="continue-card" href="/author">
              <span className="eyebrow">Author</span>
              <strong>Meet Barth T. Feese</strong>
              <span>Professional background and experience</span>
            </Link>
            <Link className="continue-card" href="/buy-contact#institutional">
              <span className="eyebrow">Engage</span>
              <strong>Institutional enquiries</strong>
              <span>Briefings, seminars and bulk-book enquiries</span>
            </Link>
          </div>
        </Container>
      </Section>

      <Section variant="tight" labelledBy="latest-h2">
        <Container>
          <div className="section-head section-head--compact">
            <p className="eyebrow">Latest</p>
            <h2 id="latest-h2">Announcements and media</h2>
            {latestInsights.length === 0 ? (
              <p className="small">
                No announcements have been published yet. The first published
                item will appear here.
              </p>
            ) : null}
          </div>
          {latestInsights.length > 0 ? (
            <ul className="insight-index">
              {latestInsights.map((item) => (
                <li key={item.id}>
                  <p className="eyebrow">{item.category.replace(/-/g, " ")}</p>
                  <h3>
                    <Link href={`/insights/${item.slug}`}>{item.title}</Link>
                  </h3>
                  {item.summary ? <p>{item.summary}</p> : null}
                </li>
              ))}
            </ul>
          ) : null}
          <Link className="link-arrow" href="/insights">
            Visit Insights &amp; Media
          </Link>
        </Container>
      </Section>
    </>
  );
}
