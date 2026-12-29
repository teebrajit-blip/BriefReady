"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildTopicPresets } from "@/lib/assumptions";
import { newId } from "@/lib/id";
import {
  AnalysisError,
  delay,
  requestAnalysis,
  requestAssumptions,
  runSampleAnalysis,
  runSampleReplyAnalysis,
} from "@/lib/client";
import { applyProposal, proposeReplyChanges, pruneResolvedConflicts } from "@/lib/reply";
import { buildChecklist } from "@/lib/brief";
import { buildQuestions, type Question } from "@/lib/questions";
import { getSample, type Sample } from "@/lib/samples";
import {
  MAX_REQUEST_CHARS,
  type AssumptionOption,
  type Conflict,
  type Item,
  type ReplyProposal,
  type SuggestedProposal,
} from "@/lib/schema";
import { clearState, loadState, saveState } from "@/lib/storage";
import AppSidebar from "./AppSidebar";
import Landing from "./Landing";
import MobileHeader from "./MobileHeader";
import SiteFooter from "./SiteFooter";
import type { AnalysisMode, SaveStatus, Stage } from "./types";
import Workspace from "./Workspace";

function friendlyError(e: unknown): string {
  if (e instanceof AnalysisError) return e.message;
  return "Something went wrong. Please try again.";
}

/** Keep only the entries whose keys are still open (e.g. after a question is resolved). */
function keepKeys<T>(record: Record<string, T>, keys: Set<string>): Record<string, T> {
  const next: Record<string, T> = {};
  for (const [key, value] of Object.entries(record)) {
    if (keys.has(key)) next[key] = value;
  }
  return next;
}

function scrollPageTop() {
  if (typeof window === "undefined") return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
}

export default function BriefReadyApp() {
  const [hydrated, setHydrated] = useState(false);
  const [phase, setPhase] = useState<"input" | "review">("input");

  // The request box
  const [requestText, setRequestText] = useState("");
  const [sampleId, setSampleId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The review workspace
  const [items, setItems] = useState<Item[]>([]);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>("live");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [coverageOn, setCoverageOn] = useState(false);
  const [briefOverride, setBriefOverride] = useState<string | null>(null);
  const [briefStale, setBriefStale] = useState(false);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [stage, setStage] = useState<Stage>("points");

  // Answering the questions: one answer box per open question, then verified changes.
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [answerBusyKey, setAnswerBusyKey] = useState<string | null>(null);
  const [answerErrors, setAnswerErrors] = useState<Record<string, string>>({});
  const [answerNotices, setAnswerNotices] = useState<Record<string, string>>({});
  const [resolvedNote, setResolvedNote] = useState<string | null>(null);
  const [proposals, setProposals] = useState<ReplyProposal[]>([]);

  // Optional per-question "Suggest an answer" proposals (never auto-generated, never Confirmed).
  const [suggestedProposals, setSuggestedProposals] = useState<SuggestedProposal[]>([]);
  const [suggestionsByKey, setSuggestionsByKey] = useState<Record<string, AssumptionOption[]>>({});
  const [suggestBusyKey, setSuggestBusyKey] = useState<string | null>(null);
  const [suggestErrors, setSuggestErrors] = useState<Record<string, string>>({});
  const [suggestNotices, setSuggestNotices] = useState<Record<string, string>>({});

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [liveAvailable, setLiveAvailable] = useState<boolean | null>(null);

  const analyseBusy = useRef(false);
  const verifyBusy = useRef(false);
  const suggestBusy = useRef(false);
  const booted = useRef(false);

  const selectedSample = useMemo(() => getSample(sampleId) ?? null, [sampleId]);

  // Sidebar counts. The workspace builds the same lists for display; both are pure and cheap.
  const sidebarQuestions = useMemo(
    () => buildQuestions(items, conflicts, requestText),
    [items, conflicts, requestText],
  );
  const sidebarChecklist = useMemo(() => buildChecklist(items), [items]);

  // Is live AI configured on this server? Only shows a status chip; never exposes the key.
  useEffect(() => {
    let alive = true;
    fetch("/api/status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (alive && data && typeof data.live === "boolean") setLiveAvailable(data.live);
      })
      .catch(() => {
        // Keep the neutral state; the analyse call will report any real problem.
      });
    return () => {
      alive = false;
    };
  }, []);

  /** Move into the review workspace with a fresh set of points. */
  const beginReview = useCallback(
    (nextItems: Item[], nextConflicts: Conflict[], mode: AnalysisMode, sample: string | null) => {
      setItems(nextItems);
      setConflicts(nextConflicts);
      setAnalysisMode(mode);
      setSampleId(sample);
      setActiveId(null);
      setCoverageOn(false);
      setBriefOverride(null);
      setBriefStale(false);
      setChecked({});
      setAnswers({});
      setAnswerErrors({});
      setAnswerNotices({});
      setResolvedNote(null);
      setProposals([]);
      setSuggestedProposals([]);
      setSuggestionsByKey({});
      setSuggestBusyKey(null);
      setSuggestErrors({});
      setSuggestNotices({});
      setStage("points");
      setPhase("review");
    },
    [],
  );

  /** Demo mode: run a sample's canned AI output through the real verification code. */
  const runDemoSample = useCallback(
    async (sample: Sample) => {
      if (analyseBusy.current) return;
      analyseBusy.current = true;
      setLoading(true);
      setError(null);
      try {
        await delay(380);
        const result = runSampleAnalysis(sample);
        beginReview(result.items, result.conflicts, "demo", sample.id);
      } catch (e) {
        setError(friendlyError(e));
      } finally {
        analyseBusy.current = false;
        setLoading(false);
      }
    },
    [beginReview],
  );

  // On first load: try ?sample=<id>, then the saved workspace, then the landing page.
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;

    const params = new URLSearchParams(window.location.search);
    const wanted = params.get("sample");
    if (wanted) {
      window.history.replaceState(null, "", window.location.pathname + window.location.hash);
      const sample = getSample(wanted);
      if (sample) {
        // Restoring from the URL / localStorage on mount is exactly what an effect is for.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setRequestText(sample.request);
        setSampleId(sample.id);
        setPhase("input");
        setHydrated(true);
        void runDemoSample(sample);
        return;
      }
    }

    const saved = loadState();
    if (saved) {
      setPhase(saved.phase);
      setRequestText(saved.requestText);
      setItems(saved.items);
      setConflicts(saved.conflicts);
      setSampleId(saved.sampleId);
      setAnalysisMode(saved.analysisMode);
      setActiveId(saved.activeId);
      setCoverageOn(saved.coverageOn);
      setBriefOverride(saved.briefOverride);
      setChecked(saved.checked);
      setAnswers(saved.answers);
      setProposals(saved.proposals);
      setSuggestedProposals(saved.suggestedProposals ?? []);
      if (saved.phase === "review") setStage("points");
    }
    setHydrated(true);
  }, [runDemoSample]);

  // Save the workspace to this browser (try/catch lives inside lib/storage).
  useEffect(() => {
    if (!hydrated) return;

    const hasData =
      phase === "review" ||
      items.length > 0 ||
      requestText.length > 0 ||
      proposals.length > 0 ||
      Object.keys(answers).length > 0;

    if (!hasData) {
      clearState();
      queueMicrotask(() => setSaveStatus("idle"));
      return;
    }

    const ok = saveState({
      v: 2,
      phase,
      requestText,
      items,
      conflicts,
      sampleId,
      analysisMode,
      activeId,
      coverageOn,
      briefOverride,
      checked,
      answers,
      proposals,
      suggestedProposals,
    });
    // Report the result of the storage write (external system) after the effect finishes.
    queueMicrotask(() => setSaveStatus(ok ? "saved" : "unavailable"));
  }, [
    hydrated,
    phase,
    requestText,
    items,
    conflicts,
    sampleId,
    analysisMode,
    activeId,
    coverageOn,
    briefOverride,
    checked,
    answers,
    proposals,
    suggestedProposals,
  ]);

  function resetAll(nextText: string, nextSampleId: string | null) {
    setPhase("input");
    setRequestText(nextText);
    setSampleId(nextSampleId);
    setItems([]);
    setConflicts([]);
    setAnalysisMode("live");
    setActiveId(null);
    setCoverageOn(false);
    setBriefOverride(null);
    setBriefStale(false);
    setChecked({});
    setAnswers({});
    setAnswerErrors({});
    setAnswerNotices({});
    setAnswerBusyKey(null);
    setResolvedNote(null);
    setProposals([]);
    setSuggestedProposals([]);
    setSuggestionsByKey({});
    setSuggestBusyKey(null);
    setSuggestErrors({});
    setSuggestNotices({});
    setError(null);
    setStage("points");
    verifyBusy.current = false;
    suggestBusy.current = false;
  }

  function handleTextChange(value: string) {
    setRequestText(value);
    setError(null);
    if (sampleId) {
      const sample = getSample(sampleId);
      if (!sample || value !== sample.request) setSampleId(null);
    }
  }

  function handlePickSample(sample: Sample) {
    if (analyseBusy.current) return;
    setRequestText(sample.request);
    setSampleId(sample.id);
    setError(null);
  }

  async function handleAnalyse() {
    if (analyseBusy.current) return;

    const trimmed = requestText.trim();
    if (!trimmed) {
      setError("Paste the client's request first — even a rough message is fine.");
      return;
    }
    if (requestText.length > MAX_REQUEST_CHARS) {
      setError(
        `That request is ${requestText.length.toLocaleString("en-US")} characters. The limit is ${MAX_REQUEST_CHARS.toLocaleString("en-US")} — shorten it and try again.`,
      );
      return;
    }

    const demo =
      selectedSample && selectedSample.request === requestText ? selectedSample : null;

    analyseBusy.current = true;
    setLoading(true);
    setError(null);
    try {
      if (demo) {
        await delay(420);
        const result = runSampleAnalysis(demo);
        beginReview(result.items, result.conflicts, "demo", demo.id);
      } else {
        const result = await requestAnalysis(trimmed);
        beginReview(result.items, result.conflicts, "live", null);
      }
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      analyseBusy.current = false;
      setLoading(false);
    }
  }

  function handleNewRequest() {
    const keepSample =
      selectedSample && selectedSample.request === requestText ? selectedSample.id : null;
    resetAll(requestText, keepSample);
  }

  function handleClear() {
    const ok =
      typeof window === "undefined" ||
      window.confirm("Clear the saved brief and everything on this device?");
    if (!ok) return;
    resetAll("", null);
    clearState();
    setSaveStatus("idle");
  }

  /** Switch the visible stage and bring the top of the workspace into view. */
  function handleStage(target: Stage) {
    setStage(target);
    scrollPageTop();
  }

  function handleToggleCoverage() {
    setCoverageOn((v) => !v);
  }

  // ---- Optional per-question "Suggest an answer" (only runs on click) ----

  async function handleSuggest(question: Question) {
    if (suggestBusy.current || !question.topic || question.topic === "other") return;
    const key = question.key;
    const topic = question.topic;

    suggestBusy.current = true;
    setSuggestBusyKey(key);
    setSuggestErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setSuggestNotices((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });

    try {
      if (analysisMode === "demo") {
        await delay(240);
        const preset = buildTopicPresets(topic, requestText);
        setSuggestionsByKey((prev) => ({
          ...prev,
          [key]: preset ? preset.options : [],
        }));
      } else {
        const result = await requestAssumptions(requestText, [topic]);
        const group = result.find((g) => g.topic === topic);
        if (!group || group.options.length === 0) {
          const preset = buildTopicPresets(topic, requestText);
          setSuggestionsByKey((prev) => ({
            ...prev,
            [key]: preset ? preset.options : [],
          }));
          setSuggestNotices((prev) => ({
            ...prev,
            [key]: "Showing starter options because Gemini returned no suggestions.",
          }));
        } else {
          setSuggestionsByKey((prev) => ({
            ...prev,
            [key]: group.options,
          }));
        }
      }
    } catch {
      const preset = buildTopicPresets(topic, requestText);
      setSuggestionsByKey((prev) => ({
        ...prev,
        [key]: preset ? preset.options : [],
      }));
      setSuggestNotices((prev) => ({
        ...prev,
        [key]: "Couldn't reach live AI right now, so starter options are shown instead.",
      }));
    } finally {
      suggestBusy.current = false;
      setSuggestBusyKey(null);
    }
  }

  function handleDismissSuggestions(key: string) {
    setSuggestionsByKey((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setSuggestErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setSuggestNotices((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function handleAcceptSuggestion(question: Question, option: AssumptionOption) {
    if (!question.topic) return;
    const proposal: SuggestedProposal = {
      id: newId(),
      questionKey: question.key,
      topic: question.topic,
      text: option.text,
      ...(option.reason ? { reason: option.reason } : {}),
    };
    setSuggestedProposals((prev) => [
      ...prev.filter((p) => p.questionKey !== question.key),
      proposal,
    ]);
    handleDismissSuggestions(question.key);
    if (briefOverride !== null) setBriefStale(true);
    setResolvedNote(
      "Saved as a proposal awaiting client approval. The brief still says “To be confirmed” until the client replies.",
    );
  }

  function handleEditSuggestedProposal(id: string, text: string) {
    setSuggestedProposals((prev) =>
      prev.map((p) => (p.id === id ? { ...p, text } : p)),
    );
    if (briefOverride !== null) setBriefStale(true);
  }

  function handleRemoveSuggestedProposal(id: string) {
    setSuggestedProposals((prev) => prev.filter((p) => p.id !== id));
    if (briefOverride !== null) setBriefStale(true);
  }

  function handleActivate(id: string) {
    const next = activeId === id ? null : id;
    setActiveId(next);
    // "Show quote in request" lives on the Points stage; open the Request stage so
    // the highlighted quote is actually visible.
    if (next) setStage("request");
  }

  function handleSaveItemText(id: string, text: string) {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, text, source: "user-edit" as const } : item,
      ),
    );
    if (briefOverride !== null) setBriefStale(true);
  }

  // ---- Answering the questions ----

  function clearAnswerMessages(key: string) {
    setAnswerErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setAnswerNotices((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function handleAnswerChange(key: string, value: string) {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    clearAnswerMessages(key);
  }

  function handleUseSampleReply(key: string) {
    const reply = selectedSample?.reply;
    if (!reply) return;
    setAnswers((prev) => ({ ...prev, [key]: reply.request }));
    clearAnswerMessages(key);
  }

  async function handleVerifyAnswer(question: Question) {
    if (verifyBusy.current) return;
    const key = question.key;
    const raw = answers[key] ?? "";
    const trimmed = raw.trim();

    const setError = (message: string) =>
      setAnswerErrors((prev) => ({ ...prev, [key]: message }));

    if (!trimmed) {
      setError("Type or paste the client's answer first.");
      return;
    }
    if (raw.length > MAX_REQUEST_CHARS) {
      setError(
        `That answer is ${raw.length.toLocaleString("en-US")} characters. The limit is ${MAX_REQUEST_CHARS.toLocaleString("en-US")} — shorten it and try again.`,
      );
      return;
    }

    // Demo mode only ever checks the canned practice reply stored with the sample.
    const demo =
      selectedSample && selectedSample.reply && selectedSample.reply.request === raw
        ? selectedSample
        : null;
    if (analysisMode === "demo" && !demo) {
      setError(
        selectedSample?.reply
          ? "Demo mode checks the stored practice reply, not new text. Choose “Use sample reply”, or paste your own request on the home page to run live AI."
          : "This demo sample has no practice reply, so there is nothing to verify an answer against. Open a sample that includes a practice reply, or paste your own request to run live AI.",
      );
      return;
    }

    verifyBusy.current = true;
    setAnswerBusyKey(key);
    clearAnswerMessages(key);
    setResolvedNote(null);

    try {
      let incoming: Item[];
      if (demo) {
        await delay(380);
        const result = runSampleReplyAnalysis(demo);
        incoming = result ? result.items : [];
      } else {
        // Live AI reads only the answer, verifies its quotes on the server, and returns
        // points; proposeReplyChanges decides which open topics it would settle.
        const result = await requestAnalysis(trimmed);
        incoming = result.items;
      }

      const nextProposals = proposeReplyChanges(items, incoming);
      if (nextProposals.length === 0) {
        setAnswerNotices((prev) => ({
          ...prev,
          [key]:
            "Checked the answer, but no new or changed point could be verified from it. Include the client's exact words — a date, an amount, a page name or a clear yes or no.",
        }));
        return;
      }

      // One pending change per topic: a fresh answer replaces an older unaccepted one.
      // The proposals panel above the questions carries the accept/reject prompt, so no
      // per-question notice is left behind if a proposal is later rejected.
      setProposals((prev) => [
        ...prev.filter((p) => !nextProposals.some((n) => n.topic === p.topic)),
        ...nextProposals,
      ]);
      window.setTimeout(() => {
        document
          .getElementById("proposals")
          ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 90);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      verifyBusy.current = false;
      setAnswerBusyKey(null);
    }
  }

  function handleAcceptProposal(proposalId: string) {
    const proposal = proposals.find((p) => p.id === proposalId);
    if (!proposal) return;

    const replaced = items.filter((i) => proposal.replaces.includes(i.id));
    const nextItems = applyProposal(items, proposal);
    const nextConflicts = pruneResolvedConflicts(nextItems, conflicts, replaced);

    setItems(nextItems);
    setConflicts(nextConflicts);
    setProposals((prev) => prev.filter((p) => p.id !== proposalId));
    setSuggestedProposals((prev) => prev.filter((p) => p.topic !== proposal.topic));
    if (activeId && !nextItems.some((i) => i.id === activeId)) setActiveId(null);
    if (briefOverride !== null) setBriefStale(true);

    // A resolved question is removed automatically. Drop the answer and messages
    // that belonged to it so nothing stale comes back if the topic reopens.
    const remainingKeys = new Set(
      buildQuestions(nextItems, nextConflicts, requestText).map((q) => q.key),
    );
    setAnswers((prev) => keepKeys(prev, remainingKeys));
    setAnswerErrors((prev) => keepKeys(prev, remainingKeys));
    setAnswerNotices((prev) => keepKeys(prev, remainingKeys));
    setResolvedNote("Change accepted. Any question it answers has been removed from the list.");
  }

  function handleRejectProposal(proposalId: string) {
    setProposals((prev) => prev.filter((p) => p.id !== proposalId));
    setResolvedNote(null);
  }

  // ---- Editable outputs ----

  function handleBriefChange(value: string) {
    setBriefOverride(value);
    setBriefStale(false);
  }

  function handleRebuildBrief() {
    setBriefOverride(null);
    setBriefStale(false);
  }

  function handleCheck(id: string, on: boolean) {
    setChecked((prev) => ({ ...prev, [id]: on }));
  }

  if (!hydrated) {
    return (
      <div className="app-loading shell" role="status" aria-live="polite">
        <span className="spinner spinner-dark" aria-hidden="true" />
        <span>Opening BriefReady…</span>
      </div>
    );
  }

  if (phase === "input") {
    return (
      <div className="app-frame">
        <AppSidebar active="new" />
        <div className="app-main">
          <MobileHeader active="new" />
          <Landing
            requestText={requestText}
            onTextChange={handleTextChange}
            onAnalyse={() => void handleAnalyse()}
            loading={loading}
            error={error}
            selectedSample={selectedSample}
            onPickSample={handlePickSample}
            liveAvailable={liveAvailable}
          />
          <SiteFooter />
        </div>
      </div>
    );
  }

  return (
    <div className="app-frame">
      <AppSidebar
        active="workspace"
        workspace={{
          active: stage,
          pointsCount: items.length,
          questionsCount: sidebarQuestions.length,
          checklistCount: sidebarChecklist.length,
          onJump: handleStage,
          onNewBrief: handleNewRequest,
        }}
      />
      <div className="app-main">
        <MobileHeader active="workspace" onNewBrief={handleNewRequest} />
        <Workspace
          title={selectedSample?.title ?? "Client brief"}
          requestText={requestText}
          items={items}
          conflicts={conflicts}
          analysisMode={analysisMode}
          activeId={activeId}
          coverageOn={coverageOn}
          briefOverride={briefOverride}
          briefStale={briefStale}
          checked={checked}
          answers={answers}
          answerBusyKey={answerBusyKey}
          answerErrors={answerErrors}
          answerNotices={answerNotices}
          proposals={proposals}
          resolvedNote={resolvedNote}
          demoReplyAvailable={Boolean(selectedSample?.reply)}
          suggestedProposals={suggestedProposals}
          suggestionsByKey={suggestionsByKey}
          suggestBusyKey={suggestBusyKey}
          suggestErrors={suggestErrors}
          suggestNotices={suggestNotices}
          stage={stage}
          saveStatus={saveStatus}
          onStage={handleStage}
          onActivate={handleActivate}
          onToggleCoverage={handleToggleCoverage}
          onSuggest={(question) => void handleSuggest(question)}
          onDismissSuggestions={handleDismissSuggestions}
          onAcceptSuggestion={handleAcceptSuggestion}
          onEditSuggestedProposal={handleEditSuggestedProposal}
          onRemoveSuggestedProposal={handleRemoveSuggestedProposal}
          onSaveItemText={handleSaveItemText}
          onBriefChange={handleBriefChange}
          onRebuildBrief={handleRebuildBrief}
          onCheck={handleCheck}
          onAnswerChange={handleAnswerChange}
          onVerifyAnswer={(question) => void handleVerifyAnswer(question)}
          onUseSampleReply={handleUseSampleReply}
          onAcceptProposal={handleAcceptProposal}
          onRejectProposal={handleRejectProposal}
          onNewRequest={handleNewRequest}
          onClear={handleClear}
        />
        <SiteFooter />
      </div>
    </div>
  );
}
