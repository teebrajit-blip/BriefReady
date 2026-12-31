"use client";

import { useState } from "react";
import { formatSuggestionQuestion } from "@/lib/assumptions";
import type { Question } from "@/lib/questions";
import {
  CATEGORY_LABELS,
  MAX_REQUEST_CHARS,
  TOPIC_LABELS,
  type AssumptionOption,
  type SuggestedProposal,
} from "@/lib/schema";
import CopyButton from "./CopyButton";
import { IconArrowRight, IconCheck, IconLock, IconPencil, IconSparkles } from "./icons";

type Props = {
  questions: Question[];
  /** What the user typed under each question, keyed by question key. */
  answers: Record<string, string>;
  /** Key of the question whose answer is being checked right now, if any. */
  busyKey: string | null;
  errors: Record<string, string>;
  notices: Record<string, string>;
  /** Accepted AI suggestions saved as proposals (awaiting client confirmation). */
  suggestedProposals: SuggestedProposal[];
  /** Per-question suggestion options, loaded only when the user clicks "Suggest". */
  suggestionsByKey: Record<string, AssumptionOption[]>;
  suggestBusyKey: string | null;
  suggestErrors: Record<string, string>;
  suggestNotices: Record<string, string>;
  demoMode: boolean;
  /** True when the loaded demo sample has a stored practice reply that can be verified. */
  sampleReplyAvailable: boolean;
  onAnswerChange: (key: string, value: string) => void;
  onVerify: (question: Question) => void;
  onUseSampleReply: (key: string) => void;
  onSuggest: (question: Question) => void;
  onDismissSuggestions: (key: string) => void;
  onAcceptSuggestion: (question: Question, option: AssumptionOption) => void;
  onEditProposal: (id: string, text: string) => void;
  onRemoveProposal: (id: string) => void;
};

export default function QuestionsPanel({
  questions,
  answers,
  busyKey,
  errors,
  notices,
  suggestedProposals,
  suggestionsByKey,
  suggestBusyKey,
  suggestErrors,
  suggestNotices,
  demoMode,
  sampleReplyAvailable,
  onAnswerChange,
  onVerify,
  onUseSampleReply,
  onSuggest,
  onDismissSuggestions,
  onAcceptSuggestion,
  onEditProposal,
  onRemoveProposal,
}: Props) {
  const [editingProposalId, setEditingProposalId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");

  if (questions.length === 0) {
    return (
      <div className="empty-state">
        <span className="empty-icon" aria-hidden="true">
          <IconCheck size={22} />
        </span>
        <h3>No open questions</h3>
        <p>
          Every important topic is either Confirmed or answered. If a change leaves something
          unclear, a new question will appear here.
        </p>
      </div>
    );
  }

  const demoBlocked = demoMode && !sampleReplyAvailable;
  const anyBusy = busyKey !== null;

  function startEditProposal(p: SuggestedProposal) {
    setEditingProposalId(p.id);
    setEditDraft(p.text);
  }

  function saveEditProposal(id: string) {
    const cleaned = editDraft.replace(/\s+/g, " ").trim();
    if (!cleaned) return;
    onEditProposal(id, cleaned);
    setEditingProposalId(null);
    setEditDraft("");
  }

  function cancelEditProposal() {
    setEditingProposalId(null);
    setEditDraft("");
  }

  return (
    <div className="questions-panel">
      <p className="panel-intro">
        Conflicts come first, then Unclear topics quoting the client&apos;s own words, then Missing
        topics. Click <strong>Suggest</strong> on any topic to draft options you can send to the
        client — proposals stay <strong>To be confirmed</strong> until the client replies and is
        verified.
      </p>

      <ol className="question-list">
        {questions.map((q, idx) => {
          const value = answers[q.key] ?? "";
          const busy = busyKey === q.key;
          const error = errors[q.key];
          const notice = notices[q.key];
          const answerId = `answer-${idx}`;
          const label = q.kind === "conflict" ? "Conflict" : q.topic ? TOPIC_LABELS[q.topic] : "Topic";
          const canVerify =
            !anyBusy && !demoBlocked && value.trim().length > 0 && value.length <= MAX_REQUEST_CHARS;

          const canSuggest = q.kind === "topic" && q.topic !== null && q.topic !== "other";
          const proposal = suggestedProposals.find((p) => p.questionKey === q.key) ?? null;
          const suggestOptions = suggestionsByKey[q.key] ?? null;
          const isSuggestBusy = suggestBusyKey === q.key;
          const suggestError = suggestErrors[q.key];
          const suggestNotice = suggestNotices[q.key];
          const isSensitiveTopic = q.topic === "budget" || q.topic === "deadline";

          // When the user accepts a proposal, the copyable question becomes a yes/no prompt.
          const copyText = proposal ? formatSuggestionQuestion(proposal.text) : q.text;

          return (
            <li key={q.key} className={`question-card${q.kind === "conflict" ? " is-conflict" : ""}`}>
              <div className="question-card-top">
                <span className="question-num" aria-hidden="true">
                  {idx + 1}
                </span>
                {q.kind === "conflict" ? (
                  <span className="badge badge-conflict">Conflict</span>
                ) : (
                  <span className="chip chip-topic">{label}</span>
                )}
                {proposal ? (
                  <span className="chip chip-proposed">Proposed, awaiting client</span>
                ) : null}
                {canSuggest && !proposal ? (
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    onClick={() => onSuggest(q)}
                    disabled={isSuggestBusy}
                    aria-busy={isSuggestBusy}
                  >
                    {isSuggestBusy ? (
                      <>
                        <span className="spinner spinner-dark" aria-hidden="true" />
                        Suggesting…
                      </>
                    ) : (
                      <>
                        <IconSparkles size={13} />
                        Suggest
                      </>
                    )}
                  </button>
                ) : null}
                <CopyButton
                  text={copyText}
                  label={proposal ? `Ready to copy question ${idx + 1}` : `Copy question ${idx + 1}`}
                  compact
                />
              </div>

              <p className="question-text">{proposal ? copyText : q.text}</p>

              {/* Accepted proposal box: clearly separated from Confirmed, editable & removable */}
              {proposal ? (
                <div className="proposal-draft" role="region" aria-label="Proposed suggestion">
                  <div className="proposal-draft-head">
                    <span className="chip chip-proposed">
                      <IconSparkles size={12} />
                      Proposed, awaiting client
                    </span>
                    <span className="proposal-draft-tag">Brief still says: To be confirmed</span>
                  </div>

                  {editingProposalId === proposal.id ? (
                    <form
                      className="proposal-draft-edit"
                      onSubmit={(e) => {
                        e.preventDefault();
                        saveEditProposal(proposal.id);
                      }}
                    >
                      <label htmlFor={`prop-edit-${proposal.id}`} className="sr-only">
                        Edit proposed suggestion
                      </label>
                      <input
                        id={`prop-edit-${proposal.id}`}
                        type="text"
                        className="proposal-draft-input"
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value)}
                      />
                      <div className="proposal-draft-actions">
                        <button
                          type="submit"
                          className="btn btn-primary btn-xs"
                          disabled={!editDraft.trim()}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          onClick={cancelEditProposal}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <p className="proposal-draft-text">
                        Proposal: <strong>{proposal.text}</strong>
                      </p>
                      <p className="proposal-draft-note">
                        Ready to copy above and send to the client. This stays out of Confirmed and
                        the checklist until the client replies.
                      </p>
                      <div className="proposal-draft-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          onClick={() => startEditProposal(proposal)}
                        >
                          <IconPencil size={12} />
                          Edit suggestion
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          onClick={() => onRemoveProposal(proposal.id)}
                        >
                          Remove
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ) : null}

              {/* On-demand AI suggestion options (only shown after user clicks "Suggest") */}
              {!proposal && (isSuggestBusy || suggestError || suggestNotice || suggestOptions) ? (
                <div className="suggest-box" role="region" aria-label="AI suggestion options">
                  <div className="suggest-box-head">
                    <span className="chip chip-suggestion">
                      <IconSparkles size={12} />
                      AI suggestion
                    </span>
                    <span className="suggest-box-sub">
                      Not from the client — accepting saves it as a proposal awaiting client reply.
                    </span>
                    {suggestOptions ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() => onDismissSuggestions(q.key)}
                      >
                        Close
                      </button>
                    ) : null}
                  </div>

                  {isSensitiveTopic ? (
                    <p className="suggest-caution">
                      Careful with {q.topic}: a single guess can mislead. Review all options and
                      edit the wording before sending.
                    </p>
                  ) : null}

                  {suggestError ? (
                    <p className="answer-error" role="alert">
                      {suggestError}
                    </p>
                  ) : null}
                  {suggestNotice ? (
                    <p className="suggest-notice" role="status">
                      {suggestNotice}
                    </p>
                  ) : null}

                  {suggestOptions && suggestOptions.length > 0 ? (
                    <ul className="suggest-options">
                      {suggestOptions.map((opt) => (
                        <li key={opt.id} className="suggest-option">
                          <div className="suggest-option-body">
                            <span className="chip chip-cat">{CATEGORY_LABELS[opt.category]}</span>
                            <p className="suggest-option-text">{opt.text}</p>
                            {opt.reason ? <p className="suggest-option-reason">{opt.reason}</p> : null}
                          </div>
                          <button
                            type="button"
                            className="btn btn-secondary btn-xs"
                            onClick={() => onAcceptSuggestion(q, opt)}
                          >
                            Accept as proposal
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : null}

              <div className="answer-block">
                <label htmlFor={answerId} className="answer-label">
                  Client&apos;s answer
                  <span className="sr-only"> to question {idx + 1}</span>
                </label>
                <textarea
                  id={answerId}
                  className="answer-input"
                  value={value}
                  onChange={(e) => onAnswerChange(q.key, e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && canVerify) {
                      e.preventDefault();
                      onVerify(q);
                    }
                  }}
                  placeholder={
                    proposal
                      ? "Paste the client's reply (for example: “Yes, that works”)…"
                      : "Type or paste the client's answer to this question…"
                  }
                  rows={2}
                  maxLength={MAX_REQUEST_CHARS}
                  disabled={busy}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `${answerId}-error` : `${answerId}-hint`}
                />

                <div className="answer-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onVerify(q)}
                    disabled={!canVerify}
                    aria-busy={busy}
                  >
                    {busy ? (
                      <>
                        <span className="spinner" aria-hidden="true" />
                        Verifying…
                      </>
                    ) : (
                      <>
                        Verify answer
                        <IconArrowRight size={14} />
                      </>
                    )}
                  </button>
                  {demoMode && sampleReplyAvailable ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onUseSampleReply(q.key)}
                      disabled={busy}
                    >
                      Use sample reply
                    </button>
                  ) : null}
                  <span id={`${answerId}-hint`} className="answer-hint">
                    {demoBlocked
                      ? "This demo sample has no practice reply, so an answer cannot be checked here."
                      : demoMode
                        ? "Demo mode checks the sample's canned reply with the real verification code."
                        : "Live AI reads the answer, then code verifies every quote before anything changes."}
                  </span>
                </div>

                {error ? (
                  <p id={`${answerId}-error`} className="answer-error" role="alert">
                    {error}
                  </p>
                ) : null}
                {notice ? (
                  <p className="answer-notice" role="status">
                    {notice}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      <p className="panel-foot privacy-line">
        <IconLock size={14} />
        <span>
          {demoMode
            ? "Demo mode — the sample reply is canned AI output, checked by the same code. No key needed."
            : "Answers are sent to Google Gemini for live checking. They are never logged."}{" "}
          Accept a verified client change and the question it resolves disappears from this list.
        </span>
      </p>
    </div>
  );
}

