"use client";

import { useMemo } from "react";
import { formatSuggestionQuestion } from "@/lib/assumptions";
import { buildBrief, buildChecklist, formatChecklist } from "@/lib/brief";
import { buildQuestions, formatQuestions, type Question } from "@/lib/questions";
import type {
  AssumptionOption,
  Conflict,
  Item,
  ReplyProposal,
  SuggestedProposal,
} from "@/lib/schema";
import type { AnalysisMode, SaveStatus, Stage } from "@/components/types";
import BriefEditor from "./BriefEditor";
import ChecklistPanel from "./ChecklistPanel";
import CopyButton from "./CopyButton";
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconCircleDash,
  IconHalf,
  IconQuote,
  IconSparkles,
} from "./icons";
import ItemList from "./ItemList";
import ProposalCard from "./ProposalCard";
import QuestionsPanel from "./QuestionsPanel";
import SourceView from "./SourceView";

export type WorkspaceProps = {
  title: string;
  requestText: string;
  items: Item[];
  conflicts: Conflict[];
  analysisMode: AnalysisMode;
  activeId: string | null;
  coverageOn: boolean;
  briefOverride: string | null;
  briefStale: boolean;
  checked: Record<string, boolean>;
  /** Answers typed under the open questions, keyed by question key. */
  answers: Record<string, string>;
  answerBusyKey: string | null;
  answerErrors: Record<string, string>;
  answerNotices: Record<string, string>;
  proposals: ReplyProposal[];
  resolvedNote: string | null;
  demoReplyAvailable: boolean;
  suggestedProposals: SuggestedProposal[];
  suggestionsByKey: Record<string, AssumptionOption[]>;
  suggestBusyKey: string | null;
  suggestErrors: Record<string, string>;
  suggestNotices: Record<string, string>;
  stage: Stage;
  saveStatus: SaveStatus;
  onStage: (stage: Stage) => void;
  onActivate: (id: string) => void;
  onToggleCoverage: () => void;
  onSuggest: (question: Question) => void;
  onDismissSuggestions: (key: string) => void;
  onAcceptSuggestion: (question: Question, option: AssumptionOption) => void;
  onEditSuggestedProposal: (id: string, text: string) => void;
  onRemoveSuggestedProposal: (id: string) => void;
  onSaveItemText: (id: string, text: string) => void;
  onBriefChange: (value: string) => void;
  onRebuildBrief: () => void;
  onCheck: (id: string, on: boolean) => void;
  onAnswerChange: (key: string, value: string) => void;
  onVerifyAnswer: (question: Question) => void;
  onUseSampleReply: (key: string) => void;
  onAcceptProposal: (id: string) => void;
  onRejectProposal: (id: string) => void;
  onNewRequest: () => void;
  onClear: () => void;
};

const STAGES: { id: Stage; label: string; step: number }[] = [
  { id: "request", label: "Request", step: 1 },
  { id: "points", label: "Points", step: 2 },
  { id: "brief", label: "Brief", step: 3 },
  { id: "questions", label: "Questions", step: 4 },
  { id: "checklist", label: "Checklist", step: 5 },
];

const STAGE_KICKER: Record<Stage, string> = {
  request: "Client request",
  points: "Points",
  brief: "Brief",
  questions: "Questions",
  checklist: "Checklist",
};

export default function Workspace(props: WorkspaceProps) {
  const {
    title,
    requestText,
    items,
    conflicts,
    analysisMode,
    activeId,
    coverageOn,
    briefOverride,
    briefStale,
    checked,
    answers,
    answerBusyKey,
    answerErrors,
    answerNotices,
    proposals,
    resolvedNote,
    demoReplyAvailable,
    suggestedProposals,
    suggestionsByKey,
    suggestBusyKey,
    suggestErrors,
    suggestNotices,
    stage,
    saveStatus,
  } = props;

  const generatedBrief = useMemo(
    () => buildBrief(items, suggestedProposals),
    [items, suggestedProposals],
  );
  const briefText = briefOverride ?? generatedBrief;
  const briefEdited = briefOverride !== null;

  const questions = useMemo(
    () => buildQuestions(items, conflicts, requestText),
    [items, conflicts, requestText],
  );
  // Copy uses the client-ready yes/no wording whenever a proposal has been accepted.
  const proposalEdits = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of suggestedProposals) {
      map[p.questionKey] = formatSuggestionQuestion(p.text);
    }
    return map;
  }, [suggestedProposals]);
  const questionsText = useMemo(
    () => formatQuestions(questions, proposalEdits),
    [questions, proposalEdits],
  );

  const checklist = useMemo(() => buildChecklist(items), [items]);
  const checklistText = useMemo(() => formatChecklist(checklist, checked), [checklist, checked]);

  const confirmed = items.filter((i) => i.status === "confirmed").length;
  const unclear = items.filter((i) => i.status === "unclear").length;
  const missing = items.filter((i) => i.status === "missing").length;
  const editedCount = items.filter((i) => i.source === "user-edit").length;
  const proposedCount = suggestedProposals.length;

  const counts: Partial<Record<Stage, number>> = {
    points: items.length,
    questions: questions.length,
    checklist: checklist.length,
  };

  const stepIndex = STAGES.findIndex((s) => s.id === stage);
  const prevStage = stepIndex > 0 ? STAGES[stepIndex - 1] : null;
  const nextStage = stepIndex < STAGES.length - 1 ? STAGES[stepIndex + 1] : null;

  return (
    <main id="main" className="page workspace">
      <div className="workspace-inner">
        <header className="work-head">
          <div className="work-head-main">
            <p className="eyebrow">Brief workspace</p>
            <h1 className="page-title-sm">{title}</h1>
            <p className="page-lead-sm">
              Work through one section at a time: check the request, review the points, then use the
              brief, questions and checklist.
            </p>
          </div>
          <div className="work-actions">
            <span className="save-status" role="status">
              {saveStatus === "saved"
                ? "Saved in this browser"
                : saveStatus === "unavailable"
                  ? "Not saved — browser storage is unavailable"
                  : ""}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={props.onNewRequest}
              title="Back to the request box. The text stays so you can tweak it."
            >
              New request
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={props.onClear}>
              Clear
            </button>
          </div>
        </header>

        <div className="review-bar" role="region" aria-label="Analysis summary">
          {analysisMode === "demo" ? (
            <span className="pill pill-demo">
              <IconSparkles size={14} />
              Demo mode — canned AI output, checked by the same code
            </span>
          ) : (
            <span className="pill pill-live">
              <IconSparkles size={14} />
              Live AI — Google Gemini, verified on the server
            </span>
          )}
          <div className="review-stats">
            <span className="stat stat-confirmed">
              <IconCheck size={14} />
              <strong>{confirmed}</strong> Confirmed
            </span>
            <span className="stat stat-unclear">
              <IconHalf size={14} />
              <strong>{unclear}</strong> Unclear
            </span>
            <span className="stat stat-missing">
              <IconCircleDash size={14} />
              <strong>{missing}</strong> Missing
            </span>
            {conflicts.length > 0 ? (
              <span className="stat stat-conflict">
                <IconQuote size={14} />
                <strong>{conflicts.length}</strong> conflict{conflicts.length === 1 ? "" : "s"}
              </span>
            ) : null}
            {editedCount > 0 ? (
              <span className="stat stat-edited">
                <strong>{editedCount}</strong> edited by you
              </span>
            ) : null}
            {proposedCount > 0 ? (
              <span className="stat stat-proposed">
                <IconSparkles size={13} />
                <strong>{proposedCount}</strong> proposed
              </span>
            ) : null}
          </div>
        </div>

        {/* Below 1280 px there is no sidebar, so the same step links appear as tabs. */}
        <div className="stage-tabs" role="tablist" aria-label="Brief sections">
          {STAGES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={stage === s.id}
              className={`stage-tab${stage === s.id ? " is-active" : ""}`}
              onClick={() => props.onStage(s.id)}
            >
              {s.label}
              {counts[s.id] !== undefined ? (
                <span className="stage-tab-count">{counts[s.id]}</span>
              ) : null}
            </button>
          ))}
        </div>

        {stage === "request" ? (
          <section className="stage" aria-labelledby="stage-title">
            <header className="stage-head">
              <div>
                <p className="stage-kicker">
                  Step {STAGES[stepIndex].step} of {STAGES.length} · {STAGE_KICKER.request}
                </p>
                <h2 id="stage-title" className="stage-title">
                  What the client actually wrote
                </h2>
                <p className="stage-sub">
                  Verified quotes are highlighted. Select one to pick out its point, or turn on Coverage
                  to see sentences that no quote touches.
                </p>
              </div>
              <div className="stage-actions">
                <button
                  type="button"
                  className={`toggle${coverageOn ? " is-on" : ""}`}
                  aria-pressed={coverageOn}
                  onClick={props.onToggleCoverage}
                >
                  <span className="toggle-track" aria-hidden="true">
                    <span className="toggle-thumb" />
                  </span>
                  <span className="toggle-label">
                    <IconSparkles size={13} />
                    Coverage
                  </span>
                </button>
              </div>
            </header>
            <div className="panel stage-card">
              <SourceView
                text={requestText}
                items={items}
                activeId={activeId}
                coverageOn={coverageOn}
                onSelect={props.onActivate}
              />
            </div>
          </section>
        ) : null}

        {stage === "points" ? (
          <section className="stage" aria-labelledby="stage-title">
            <header className="stage-head">
              <div>
                <p className="stage-kicker">
                  Step {STAGES[stepIndex].step} of {STAGES.length} · {STAGE_KICKER.points}
                </p>
                <h2 id="stage-title" className="stage-title">
                  Points found in the request
                </h2>
                <p className="stage-sub">
                  Grouped by how much the request supports them. Edit any clumsy wording — it is then
                  marked <strong>Edited by you</strong>. Open a point&apos;s quote to see it in the
                  request.
                </p>
              </div>
            </header>

            {conflicts.length > 0 ? (
              <div className="notice notice-error notice-row" role="status">
                <p>
                  <strong>
                    {conflicts.length} contradiction{conflicts.length === 1 ? "" : "s"} found.
                  </strong>{" "}
                  Both sides are quoted and marked Unclear below. Answer the conflict question
                  {conflicts.length === 1 ? "" : "s"} to settle {conflicts.length === 1 ? "it" : "them"}.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => props.onStage("questions")}
                >
                  Open questions
                  <IconArrowRight size={14} />
                </button>
              </div>
            ) : null}

            <div className="panel stage-card">
              <p className="quote-check-note">
                <strong>Check that each quote really supports its point.</strong> Code can prove the
                words exist in the request, not that they mean what the label says.
              </p>
              <ItemList
                items={items}
                activeId={activeId}
                onActivate={props.onActivate}
                onSaveText={props.onSaveItemText}
              />
            </div>
          </section>
        ) : null}

        {stage === "brief" ? (
          <section className="stage" aria-labelledby="stage-title">
            <header className="stage-head">
              <div>
                <p className="stage-kicker">
                  Step {STAGES[stepIndex].step} of {STAGES.length} · {STAGE_KICKER.brief}
                </p>
                <h2 id="stage-title" className="stage-title">
                  The brief
                </h2>
                <p className="stage-sub">
                  Built only from Confirmed points, with a fixed heading for every topic. Edit any
                  line — your version is kept and marked as yours.
                </p>
              </div>
              <div className="stage-actions">
                <CopyButton text={briefText} label="Copy brief" disabled={briefText.trim().length === 0} />
              </div>
            </header>
            <div className="panel stage-card">
              <BriefEditor
                briefText={briefText}
                edited={briefEdited}
                outOfDate={briefEdited && briefStale}
                onChange={props.onBriefChange}
                onRebuild={props.onRebuildBrief}
              />
            </div>
          </section>
        ) : null}

        {stage === "questions" ? (
          <section className="stage" aria-labelledby="stage-title">
            <header className="stage-head">
              <div>
                <p className="stage-kicker">
                  Step {STAGES[stepIndex].step} of {STAGES.length} · {STAGE_KICKER.questions}
                </p>
                <h2 id="stage-title" className="stage-title">
                  Questions for the client
                </h2>
                <p className="stage-sub">
                  One per open topic, written from the client&apos;s own words. Add their answer under a
                  question and verify it — when you accept the change, the question disappears.
                </p>
              </div>
              <div className="stage-actions">
                <CopyButton
                  text={questionsText}
                  label="Copy questions"
                  disabled={questions.length === 0}
                />
              </div>
            </header>

            {resolvedNote ? (
              <div className="notice notice-info notice-row" role="status">
                <p>{resolvedNote}</p>
              </div>
            ) : null}

            {proposals.length > 0 ? (
              <section id="proposals" className="panel proposals-panel" aria-labelledby="proposals-title">
                <div className="proposals-head">
                  <div>
                    <h3 id="proposals-title" className="proposals-title">
                      <IconSparkles size={15} />
                      Proposed changes
                    </h3>
                    <p className="proposals-sub">
                      Checked against the client&apos;s answer with the same quote checks. Nothing
                      changes until you accept each one.
                    </p>
                  </div>
                  <span className="chip chip-edited">
                    {proposals.length} pending
                  </span>
                </div>
                {proposals.map((proposal) => (
                  <ProposalCard
                    key={proposal.id}
                    proposal={proposal}
                    oldItems={items}
                    onAccept={() => props.onAcceptProposal(proposal.id)}
                    onReject={() => props.onRejectProposal(proposal.id)}
                  />
                ))}
              </section>
            ) : null}

            <div className="panel stage-card">
              <QuestionsPanel
                questions={questions}
                answers={answers}
                busyKey={answerBusyKey}
                errors={answerErrors}
                notices={answerNotices}
                suggestedProposals={suggestedProposals}
                suggestionsByKey={suggestionsByKey}
                suggestBusyKey={suggestBusyKey}
                suggestErrors={suggestErrors}
                suggestNotices={suggestNotices}
                demoMode={analysisMode === "demo"}
                sampleReplyAvailable={demoReplyAvailable}
                onAnswerChange={props.onAnswerChange}
                onVerify={props.onVerifyAnswer}
                onUseSampleReply={props.onUseSampleReply}
                onSuggest={props.onSuggest}
                onDismissSuggestions={props.onDismissSuggestions}
                onAcceptSuggestion={props.onAcceptSuggestion}
                onEditProposal={props.onEditSuggestedProposal}
                onRemoveProposal={props.onRemoveSuggestedProposal}
              />
            </div>
          </section>
        ) : null}

        {stage === "checklist" ? (
          <section className="stage" aria-labelledby="stage-title">
            <header className="stage-head">
              <div>
                <p className="stage-kicker">
                  Step {STAGES[stepIndex].step} of {STAGES.length} · {STAGE_KICKER.checklist}
                </p>
                <h2 id="stage-title" className="stage-title">
                  Delivery checklist
                </h2>
                <p className="stage-sub">
                  One tick box for every Confirmed deliverable or feature, plus points confirmed by
                  accepted client answers. Unclear items stay out until they are settled.
                </p>
              </div>
              <div className="stage-actions">
                <CopyButton
                  text={checklistText}
                  label="Copy checklist"
                  disabled={checklist.length === 0}
                />
              </div>
            </header>
            <div className="panel stage-card">
              <ChecklistPanel entries={checklist} checked={checked} onCheck={props.onCheck} />
            </div>
          </section>
        ) : null}

        <nav className="stage-nav" aria-label="Workspace steps">
          {prevStage ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => props.onStage(prevStage.id)}
            >
              <IconArrowLeft size={14} />
              {prevStage.label}
            </button>
          ) : (
            <span className="stage-nav-spacer" />
          )}
          <span className="stage-pos">
            Step {stepIndex + 1} of {STAGES.length}
          </span>
          {nextStage ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => props.onStage(nextStage.id)}
            >
              {nextStage.label}
              <IconArrowRight size={14} />
            </button>
          ) : (
            <span className="stage-nav-spacer" />
          )}
        </nav>
      </div>
    </main>
  );
}

