import type { Metadata } from "next";
import Link from "next/link";
import AppSidebar from "@/components/AppSidebar";
import MobileHeader from "@/components/MobileHeader";
import SiteFooter from "@/components/SiteFooter";
import { IconArrowLeft, IconArrowRight, IconQuote } from "@/components/icons";
import { REQUIRED_TOPICS, TOPIC_LABELS, type Topic } from "@/lib/schema";
import { SAMPLES, TRAIT_LABELS } from "@/lib/samples";

export const metadata: Metadata = {
  title: "Test notebook",
  description:
    "Twenty realistic client requests — vague, tentative, contradictory, Hinglish, typo-ridden and one with a hostile line — with the labels BriefReady expects after verification.",
};

function TopicChips({ topics, tone }: { topics: Topic[]; tone: "confirmed" | "unclear" | "missing" }) {
  if (topics.length === 0) return <span className="expected-none">None</span>;
  return (
    <span className="expected-chips">
      {topics.map((t) => (
        <span key={t} className={`expected-chip tone-${tone}`}>
          {TOPIC_LABELS[t]}
        </span>
      ))}
    </span>
  );
}

export default function SamplesPage() {
  const traitCounts = SAMPLES.reduce<Record<string, number>>((acc, sample) => {
    for (const t of sample.traits) acc[t] = (acc[t] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="app-frame">
      <AppSidebar active="samples" />
      <div className="app-main">
        <MobileHeader active="samples" />
        <main id="main" className="page samples-page">
          <Link href="/" className="back-link">
            <IconArrowLeft size={15} />
            Back to BriefReady
          </Link>
          <header className="page-head">
            <div className="page-head-main">
              <p className="eyebrow">
                Test notebook <span className="eyebrow-sep">·</span> {SAMPLES.length} requests
              </p>
              <h1 className="page-title">Test requests</h1>
              <p className="page-lead">
                Every request below runs through the real verification code before it reaches you. For
                sample requests, the raw output a language model would return is stored beside the
                request, and the same checks that guard live analysis produce the labels. Each entry
                shows the labels the test suite expects, so the notebook cannot drift without a test
                failing.
              </p>
            </div>
          </header>

          <ul className="trait-summary" aria-label="Traits covered by the notebook">
            {Object.entries(TRAIT_LABELS).map(([trait, label]) => (
              <li key={trait} className="trait-pill">
                {label}
                <span>{traitCounts[trait] ?? 0}</span>
              </li>
            ))}
          </ul>

          <ol className="notebook">
            {SAMPLES.map((sample, index) => (
              <li key={sample.id} id={sample.id} className="note-card">
                <div className="note-head">
                  <span className="note-num" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="note-heading">
                    <h2 className="note-title">
                      {sample.title}
                      {sample.demo ? <span className="chip chip-demo">Featured sample</span> : null}
                    </h2>
                    <p className="note-blurb">{sample.blurb}</p>
                    <ul className="note-traits" aria-label="Traits">
                      {sample.traits.map((t) => (
                        <li key={t} className="chip chip-soft">
                          {TRAIT_LABELS[t]}
                        </li>
                      ))}
                      {sample.reply ? (
                        <li className="chip chip-reply">Includes a practice client reply</li>
                      ) : null}
                    </ul>
                  </div>
                </div>

                <div className="note-body">
                  <figure className="note-request">
                    <figcaption className="note-label">
                      <IconQuote size={14} /> Request
                    </figcaption>
                    <blockquote>{sample.request}</blockquote>
                  </figure>

                  <div className="expected">
                    <h3 className="note-label">Expected labels after verification</h3>
                    <dl className="expected-grid">
                      <div className="expected-row">
                        <dt>Confirmed</dt>
                        <dd>
                          <TopicChips topics={sample.expected.confirmedTopics} tone="confirmed" />
                        </dd>
                      </div>
                      <div className="expected-row">
                        <dt>Unclear</dt>
                        <dd>
                          <TopicChips topics={sample.expected.unclearTopics} tone="unclear" />
                        </dd>
                      </div>
                      <div className="expected-row">
                        <dt>Missing</dt>
                        <dd>
                          <TopicChips topics={sample.expected.missingTopics} tone="missing" />
                        </dd>
                      </div>
                      <div className="expected-row">
                        <dt>Conflicts</dt>
                        <dd>
                          <span
                            className={`expected-count${sample.expected.conflicts > 0 ? " has-conflict" : ""}`}
                          >
                            {sample.expected.conflicts}
                          </span>
                        </dd>
                      </div>
                    </dl>
                    <p className="expected-note">
                      Unlisted checklist topics are covered by other statuses;{" "}
                      {REQUIRED_TOPICS.length} topics are required and &ldquo;Other&rdquo; is never marked
                      Missing.
                    </p>
                  </div>
                </div>

                <div className="note-actions">
                  <Link
                    href={`/?sample=${encodeURIComponent(sample.id)}`}
                    className="btn btn-primary btn-sm"
                  >
                    Open in demo
                    <IconArrowRight size={15} />
                  </Link>
                  <span className="note-actions-hint">
                    Runs the canned AI output for this request through the real checks. No API key
                    needed.
                  </span>
                </div>
              </li>
            ))}
          </ol>

          <div className="samples-back">
            <Link href="/" className="btn btn-secondary">
              Back to BriefReady
            </Link>
          </div>
        </main>
        <SiteFooter />
      </div>
    </div>
  );
}

