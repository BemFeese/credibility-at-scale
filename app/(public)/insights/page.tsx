import type { Metadata } from "next";
import Link from "next/link";

import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section, SectionHead } from "@/components/ui/Section";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  fundMatchFunctions,
  modelApplications,
  pcrgDimensions,
} from "@/lib/content/public";
import {
  getExcerptsView,
  getPressAssets,
  getPublishedInsights,
} from "@/lib/content/repository";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "Insights & Media",
  description:
    "Book insights and frameworks, selected reading extracts, PCRG and FundMatch, system dynamics, and media information for Credibility at Scale by Barth T. Feese.",
  path: "/insights",
});

function humanBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function InsightsPage() {
  const [excerptList, publishedInsights, pressAssets] = await Promise.all([
    getExcerptsView(),
    getPublishedInsights(),
    getPressAssets(),
  ]);

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Insights & Media", path: "/insights" },
        ])}
      />
      <PageHeader
        eyebrow="Insights & Media"
        title="Insights & Media"
        lead="Book insights and frameworks, selected reading extracts, the proposed institutional frameworks and the system-dynamics methodology introduced in Credibility at Scale, together with media and press information."
      />

      <nav className="insights-subnav" aria-label="On this page">
        <Container>
          <a href="#book-insights">Book Insights &amp; Frameworks</a>
          <a href="#selected-insights">Selected Insights</a>
          <a href="#pcrg">PCRG &amp; FundMatch</a>
          <a href="#system-dynamics">System Dynamics</a>
          <a href="#media">Media &amp; announcements</a>
          <a href="#press-kit">Press kit</a>
        </Container>
      </nav>

      <Section labelledBy="book-insights-h2" id="book-insights">
        <Container>
          <SectionHead
            eyebrow="Content group"
            title="Book Insights & Frameworks"
            id="book-insights-h2"
            intro="Selected insights, the proposed institutional frameworks and the system-dynamics methodology introduced in the book, presented together for readers, practitioners and researchers."
          />
          <div className="grid-cards grid-cards--three">
            <article className="content-card">
              <p className="eyebrow">Selected Insights</p>
              <h3>Four ideas from the book</h3>
              <p>
                Short reading extracts on institutional credibility, project
                readiness, financing alignment and system dynamics.
              </p>
              <a className="link-arrow" href="#selected-insights">
                Read the selected insights
              </a>
            </article>
            <article className="content-card">
              <p className="eyebrow">Institutional architecture</p>
              <h3>PCRG and FundMatch</h3>
              <p>
                The proposed Project Costing and Readiness Gate and the proposed
                FundMatch financing interface, with their disclosures.
              </p>
              <a className="link-arrow" href="#pcrg">
                Explore the frameworks
              </a>
            </article>
            <article className="content-card">
              <p className="eyebrow">Methodology</p>
              <h3>System dynamics</h3>
              <p>
                The model structure, scenarios, applications and the limitations
                that qualify the findings.
              </p>
              <a className="link-arrow" href="#system-dynamics">
                Read about the methodology
              </a>
            </article>
          </div>
        </Container>
      </Section>

      <Section variant="rule" labelledBy="selected-h2" id="selected-insights">
        <Container>
          <SectionHead
            eyebrow="Selected Insights"
            title="Four ideas from the book"
            id="selected-h2"
            intro="These short reading extracts introduce the book’s central arguments about institutional credibility, project readiness, financing and results."
          />
          <div className="insight-list">
            {excerptList.map((excerpt, index) => (
              <article className="insight-entry" key={excerpt.title}>
                <p className="eyebrow">0{index + 1}</p>
                <h3>{excerpt.title}</h3>
                <div className="prose">
                  {excerpt.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </article>
            ))}
          </div>
          <p className="editorial-note">
            Editorial note: These are promotional adaptations of the book’s
            central arguments, not verified verbatim quotations from the
            manuscript.
          </p>
        </Container>
      </Section>

      <Section id="pcrg" labelledBy="pcrg-h2">
        <Container>
          <SectionHead
            eyebrow="Institutional architecture"
            title="Project Costing and Readiness Gate"
            id="pcrg-h2"
            intro="PCRG is a proposed institutional framework for strengthening the preparation, assessment and readiness of development projects before they proceed towards financing and implementation."
          />
          <p className="measure">
            It responds to the gap between identifying development priorities
            and developing credible investment proposals that meet technical,
            financial, institutional and governance requirements for
            implementation.
          </p>
          <h3 className="subsection-title">Four complementary dimensions</h3>
          <div className="grid-cards grid-cards--two">
            {pcrgDimensions.map(([title, text], index) => (
              <article className="content-card" key={title}>
                <p className="eyebrow">0{index + 1} · 25%</p>
                <h4>{title}</h4>
                <p>{text}</p>
              </article>
            ))}
          </div>
          <p className="framework-disclosure">
            PCRG is a proposed framework for institutional adaptation, not an
            assertion that a new statutory government approval process has been
            established. It does not replace technical appraisal, statutory
            approvals, independent due diligence or financing decisions by the
            relevant authorities and institutions.
          </p>

          <div className="fundmatch-block" id="fundmatch">
            <p className="eyebrow">Financing interface</p>
            <h3>FundMatch</h3>
            <p className="lead">
              Connecting development priorities with aligned financing.
            </p>
            <p className="measure">
              FundMatch is a proposed Policy-Tech financing interface designed
              to connect credible development priorities and investment
              opportunities with appropriately aligned financing sources,
              institutions and instruments. While PCRG focuses on strengthening
              project costing and readiness, FundMatch operates at the financing
              interface.
            </p>
            <ol className="function-list">
              {fundMatchFunctions.map((item, index) => (
                <li key={item}>
                  <span className="sequence-number">0{index + 1}</span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
            <p className="framework-disclosure">
              FundMatch is not itself a financing institution, investment
              approval authority or substitute for financiers’ due diligence.
              Government institutions retain their statutory responsibilities;
              prospective financiers retain independent appraisal, risk
              assessment and financing decisions.
            </p>
          </div>

          <div
            className="architecture-flow"
            aria-label="Proposed relationship between development priorities, PCRG, FundMatch, and independent financing decisions"
          >
            <div>
              <strong>Development priorities</strong>
              <span>National, subnational and sectoral plans</span>
            </div>
            <span className="flow-arrow" aria-hidden="true">
              ↓
            </span>
            <div>
              <strong>PCRG</strong>
              <span>
                Planning · Costing · Resource mobilisation · Governance
              </span>
            </div>
            <span className="flow-arrow" aria-hidden="true">
              ↓
            </span>
            <div>
              <strong>FundMatch</strong>
              <span>Financing discovery, alignment and matching</span>
            </div>
            <span className="flow-arrow" aria-hidden="true">
              ↓
            </span>
            <div>
              <strong>Financing decisions and implementation</strong>
              <span>
                Independent appraisal, approval, financing and execution by
                responsible institutions
              </span>
            </div>
          </div>
          <p className="measure">
            Together, PCRG and FundMatch seek to improve the institutional
            pathway from development priorities to credible investments,
            financing decisions and measurable results. Performance feedback
            supports institutional learning and continuous improvement.
          </p>
        </Container>
      </Section>

      <Section variant="rule" id="system-dynamics" labelledBy="dynamics-h2">
        <Container>
          <SectionHead
            eyebrow="Methodology"
            title="Understanding how institutional credibility evolves over time"
            id="dynamics-h2"
            intro="The book uses system dynamics to examine how institutional credibility develops, influences financing and implementation, and changes under different reform conditions."
          />
          <div className="prose">
            <h3>Why system dynamics?</h3>
            <p>
              Development finance and institutional reform involve relationships
              that evolve over time. Institutional credibility, project
              readiness, financing flows, implementation performance and
              development outcomes interact through feedback, delays, cumulative
              effects and changing institutional conditions.
            </p>
            <p>
              The methodology combines conceptual systems analysis with an
              implemented simulation model. It represents selected relationships
              as causal feedback structures and then as a stock-and-flow model.
              The purpose is to understand behaviour under alternative
              assumptions rather than to produce deterministic predictions.
            </p>
          </div>
          <div className="grid-cards grid-cards--three model-stocks">
            <article className="content-card">
              <p className="eyebrow">Stock 01</p>
              <h3>Institutional credibility</h3>
              <p>
                Accumulates or erodes through project readiness, delivery
                performance and institutional learning.
              </p>
            </article>
            <article className="content-card">
              <p className="eyebrow">Stock 02</p>
              <h3>Cumulative FundMatch financing</h3>
              <p>
                Represents financing accumulated through the model’s financing
                mechanism.
              </p>
            </article>
            <article className="content-card">
              <p className="eyebrow">Stock 03</p>
              <h3>Development outcome index</h3>
              <p>
                Represents the cumulative development-outcome dimension captured
                in the model.
              </p>
            </article>
          </div>
          <div className="model-spec">
            <div>
              <span>Simulation period</span>
              <strong>2026–2035</strong>
            </div>
            <div>
              <span>Broader analytical horizon</span>
              <strong>2026–2065</strong>
            </div>
            <div>
              <span>Time step</span>
              <strong>0.25 years</strong>
            </div>
            <div>
              <span>Initial institutional credibility</span>
              <strong>0.20</strong>
            </div>
            <div>
              <span>Software</span>
              <strong>Vensim PLE 10.0.0</strong>
            </div>
            <div>
              <span>Approach</span>
              <strong>Scenario-based simulation</strong>
            </div>
          </div>
          <SectionHead
            eyebrow="Scenario analysis"
            title="Exploring alternative institutional pathways"
            intro="The Chapter 6 model examines how project-readiness and institutional conditions may influence the evolution of credibility, financing and development outcomes."
          />
          <div className="grid-cards grid-cards--three">
            <article className="content-card">
              <h3>Stalled reform</h3>
              <p>Weak institutional progress; PCRG pass rate 0.30.</p>
            </article>
            <article className="content-card">
              <h3>Baseline</h3>
              <p>Intermediate institutional trajectory; PCRG pass rate 0.50.</p>
            </article>
            <article className="content-card">
              <h3>Reform</h3>
              <p>Improved institutional conditions; PCRG pass rate 0.75.</p>
            </article>
          </div>
          <p className="measure mt-6">
            Sensitivity analysis and Monte Carlo experiments examine how
            parameter variation affects simulated behaviour and the robustness
            of the model relationships. The simulations are conditional
            outcomes, not forecasts or empirical proof that an intervention will
            produce a specified result.
          </p>
          <SectionHead
            eyebrow="Policy applications"
            title="From analytical modelling to development policy"
            intro="The approach is intended to support analysis of development-financing constraints and institutional reform choices."
          />
          <div className="grid-cards grid-cards--two">
            {modelApplications.map(([title, text]) => (
              <article className="content-card" key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
          <aside className="methodology-note">
            <h3>Model scope and limitations</h3>
            <p>
              The model is an illustrative, bounded simulation. Its trajectories
              depend on the model structure, equations, parameter values,
              initial conditions and scenario assumptions. It is not presented
              as an empirically validated forecast of Nigeria’s future financing
              or development performance. Further empirical calibration,
              institutional data collection and contextual validation are needed
              before operational application to specific institutions, projects
              or jurisdictions.
            </p>
          </aside>
          <p className="measure">
            Nigeria provides an important context for the analysis. The framework
            is also intended to have wider relevance for African economies and
            the Global South, provided its assumptions, parameters, indicators
            and relationships are appropriately contextualised and tested.
          </p>
        </Container>
      </Section>

      <Section id="media" labelledBy="media-h2">
        <Container>
          <SectionHead
            eyebrow="Media"
            title="Announcements and media"
            id="media-h2"
            intro="Published announcements, interviews, events and media coverage are listed here once available."
          />
          {publishedInsights.length === 0 ? (
            <div className="empty-state">
              <h2>No announcements have been published yet</h2>
              <p>
                The first published announcement or media item will appear here.
                Nothing is displayed in advance of publication.
              </p>
            </div>
          ) : (
            <ul className="insight-index">
              {publishedInsights.map((item) => (
                <li key={item.id}>
                  <p className="eyebrow">{item.category.replace(/-/g, " ")}</p>
                  <h3>
                    {item.externalUrl ? (
                      <a href={item.externalUrl} rel="noopener noreferrer">
                        {item.title}
                      </a>
                    ) : (
                      <Link href={`/insights/${item.slug}`}>{item.title}</Link>
                    )}
                  </h3>
                  {item.summary ? <p>{item.summary}</p> : null}
                  {item.publishedAt ? (
                    <p className="caption">
                      <time dateTime={item.publishedAt}>
                        {new Date(item.publishedAt).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </time>
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Container>
      </Section>

      <Section variant="rule" id="press-kit" labelledBy="press-h2">
        <Container>
          <SectionHead
            eyebrow="Press"
            title="Press kit"
            id="press-h2"
            intro="Downloadable press materials appear here once an administrator uploads them to the media library."
          />
          {pressAssets.length === 0 ? (
            <>
              <p className="measure">
                No press-kit file has been published yet. For press enquiries,
                use the contact details on the{" "}
                <Link href="/buy-contact">Buy / Contact page</Link>.
              </p>
              <p className="status-note">No downloadable press file yet</p>
            </>
          ) : (
            <ul className="press-downloads">
              {pressAssets.map((asset) => (
                <li key={asset.id}>
                  <a
                    className="link-arrow"
                    href={`/downloads/${asset.id}`}
                    download
                  >
                    {asset.alt.trim() || asset.filename}
                  </a>
                  <span className="caption">
                    {asset.mime} · {humanBytes(asset.bytes)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="measure">
            For press enquiries, contact details are listed on the{" "}
            <Link href="/buy-contact">Buy / Contact page</Link>.
          </p>
        </Container>
      </Section>
    </>
  );
}
