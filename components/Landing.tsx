"use client";

import type { Sample } from "@/lib/samples";
import type { Status } from "@/lib/schema";
import RequestInput from "./RequestInput";
import StatusBadge, { STATUS_COPY } from "./StatusBadge";

type Props = {
  requestText: string;
  onTextChange: (value: string) => void;
  onAnalyse: () => void;
  loading: boolean;
  error: string | null;
  selectedSample: Sample | null;
  onPickSample: (sample: Sample) => void;
  liveAvailable: boolean | null;
};

const STEPS = [
  {
    n: "01",
    title: "AI reads and identifies",
    body: "The model scans the request for relevant details and copies supporting text word for word. Every identified point comes from the original request, and not invented.",
  },
  {
    n: "02",
    title: "Code checks every quote",
    body: "Any point without an exact match in the original request is removed. Vague words, uncertainty, contradictions and misread negations are flagged as Unclear.",
  },
  {
    n: "03",
    title: "A standard checklist identifies missing details",
    body: "Eight important topics become Missing when nobody mentions them. Silence is never treated as a yes.",
  },
  {
    n: "04",
    title: "Review, decide and share",
    body: "Share the questions with your client, paste their responses under each one, accept or reject the verified changes, then copy the brief, questions and checklist.",
  },
];

const UPGRADES = [
  {
    title: "Client reply loop",
    body: "Paste the client's response under the question it addresses. Each answer goes through the same verification process, with proposed changes displayed before and after. Nothing is updated without your approval, and resolved questions are removed",
  },
  {
    title: "Contradiction detection",
    body: "When requirements contradict each other bpth supporting quotes are verified and marked Unclear, and a conflict question moves to the top of the list.",
  },
  {
    title: "Check source coverage",
    body: "Identify sentences in the original request that aren't supported by any verified quote, so you can see at a glance what the AI may have overlooked.",
  },
];

export default function Landing({
  requestText,
  onTextChange,
  onAnalyse,
  loading,
  error,
  selectedSample,
  onPickSample,
  liveAvailable,
}: Props) {
  return (
    <main id="main" className="page landing">
      <header className="page-head">
        <div className="page-head-main">
          <p className="eyebrow">New brief</p>
          <h1 className="page-title">Turn a client request into a brief you can trust.</h1>
          <p className="page-lead">
            Paste a client&apos;s message and let BriefReady organise every requirement into <strong>Confirmed</strong>,{" "}
            <strong>Unclear</strong> or <strong>Missing</strong> categories. Every confirmed point is backed by the client&apos;s own words.
          </p>
        </div>
        <div className="ai-status">
          {liveAvailable === true ? (
            <span className="status-chip status-chip-ok">
              <span className="status-dot" aria-hidden="true" />
              Live AI ready
              <span className="status-chip-sub">Google Gemini</span>
            </span>
          ) : liveAvailable === false ? (
            <span className="status-chip status-chip-warn">
              <span className="status-dot" aria-hidden="true" />
              Samples only
              <span className="status-chip-sub">Live AI not configured</span>
            </span>
          ) : null}
        </div>
      </header>

      <div className="landing-grid">
        <RequestInput
          value={requestText}
          onChange={onTextChange}
          onAnalyse={onAnalyse}
          loading={loading}
          error={error}
          selectedSample={selectedSample}
          onPickSample={onPickSample}
          liveAvailable={liveAvailable}
        />

        <aside className="landing-aside" aria-label="How BriefReady works">
          <section className="panel aside-panel">
            <h2 className="aside-title">What the labels mean</h2>
            <ul className="label-legend">
              {(["confirmed", "unclear", "missing"] as Status[]).map((status) => (
                <li key={status} className={`legend-item legend-${status}`}>
                  <StatusBadge status={status} size="sm" />
                  <p>{STATUS_COPY[status].description}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel aside-panel">
            <h2 className="aside-title">What you get</h2>
            <ol className="mini-steps">
              <li>
                <span className="mini-num" aria-hidden="true">
                  1
                </span>
                <div>
                  <strong>Verified points</strong>
                  <p>Quotes checked by code against the request. Hedges, contradictions and misread negations become Unclear.</p>
                </div>
              </li>
              <li>
                <span className="mini-num" aria-hidden="true">
                  2
                </span>
                <div>
                  <strong>An editable brief</strong>
                  <p>Only Confirmed points appear as facts. Gaps are never guessed. Edit any line and it is marked as yours.</p>
                </div>
              </li>
              <li>
                <span className="mini-num" aria-hidden="true">
                  3
                </span>
                <div>
                  <strong>Questions and a checklist</strong>
                  <p>Questions in the client&apos;s own words with an answer box under each, plus one tick box per Confirmed deliverable, feature or accepted client answer.</p>
                </div>
              </li>
            </ol>
          </section>
        </aside>
      </div>

      <section className="landing-section" aria-labelledby="how-title">
        <div className="section-heading">
          <p className="eyebrow">How it works</p>
          <h2 id="how-title" className="section-title">
            AI finds the words. Code decides what they prove.
          </h2>
          <p className="section-lead">
            A model reads messy text well but fills gaps with guesses. BriefReady splits the job so the
            guessy part can never reach your brief unchecked.
          </p>
        </div>
        <ol className="steps-grid">
          {STEPS.map((step) => (
            <li key={step.n} className="step-card">
              <span className="step-n" aria-hidden="true">
                {step.n}
              </span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing-section" aria-labelledby="upgrades-title">
        <div className="section-heading">
          <p className="eyebrow">Beyond the basics</p>
          <h2 id="upgrades-title" className="section-title">
            Three upgrades that close the loop.
          </h2>
        </div>
        <div className="extras-grid">
          {UPGRADES.map((item, index) => (
            <article key={item.title} className="extra-card">
              <span className="step-n" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

