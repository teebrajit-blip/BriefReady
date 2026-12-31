import { hasNegation, norm, quotesTouch } from "./analyse";
import { normWithMap, sentenceSpans } from "./coverage";
import { REQUIRED_TOPICS, type Conflict, type Item, type Topic } from "./schema";

/**
 * Questions are written by our own code, from the client's own words.
 *
 *  - Conflict questions come first and quote both sides.
 *  - A topic that is Unclear gets a question built around the client's wording
 *    (the point's quote, widened to its sentence when that fits). The hedge
 *    that made it unclear ("Maybe I also need a blog section") stays visible.
 *  - A topic that is Missing has no client wording to quote, so it gets the
 *    plain question for that topic, with a short factual bridge when the rest
 *    of the request is already clear ("Every other topic is confirmed — …").
 *  - A topic whose only Unclear points are two sides of a verified conflict
 *    is already asked by the conflict question, so it is not asked twice.
 *
 * No AI is involved here, so a question can never introduce a fact, date or
 * amount that the client did not write.
 */
export const QUESTION_ORDER: Topic[] = [
  "pages",
  "features",
  "deadline",
  "content",
  "acceptance",
  "budget",
  "responsibilities",
  "design",
  "other",
];

/** Plain fallback question per topic, used when there is no client wording to build on. */
export const TOPIC_QUESTIONS: Record<Topic, string> = {
  pages: "Which pages do you need?",
  features: "Which features must be included, and which are optional?",
  deadline: "What exact date do you need this by?",
  content: "Who will provide the text, images and other content?",
  acceptance: "How will you decide the work is finished and approved?",
  budget: "What is your budget for this project?",
  responsibilities: "What will you handle, and what do you expect us to handle?",
  design: "Do you have brand guidelines, colours or examples you want us to follow?",
  other: "Is there anything else that matters for this project?",
};

/** What to ask after quoting an Unclear point, per topic. */
const QUOTED_ASKS: Record<Topic, string> = {
  pages: "which pages do you need?",
  features: "which features must be included, and which are optional?",
  deadline: "what exact date do you need this by?",
  content: "who will provide the text, images and other content?",
  acceptance: "how will you decide the work is finished and approved?",
  budget: "what is your budget for this project?",
  responsibilities: "what will you handle, and what do you expect us to handle?",
  design: "what should the look be? Share any colours, examples or brand guidelines.",
  other: "what exactly do you mean, and how should we handle it?",
};

/** Longest client wording we are willing to quote inside a question. */
const MAX_WORDING = 130;

export type Question = {
  /** Stable key so a user's edit stays attached to the same question. */
  key: string;
  kind: "conflict" | "topic";
  topic: Topic | null;
  conflictId?: string;
  text: string;
};

export function conflictQuestionText(conflict: Conflict): string {
  return `Your request says both “${conflict.quoteA}” and “${conflict.quoteB}”. Which one is correct?`;
}

function lowerFirst(s: string): string {
  if (!s) return s;
  const firstWord = s.split(/\s+/)[0];
  // Leave the pronoun "I" and acronyms such as "FAQ" alone.
  if (firstWord === "I") return s;
  if (firstWord.length > 1 && firstWord === firstWord.toUpperCase() && /[A-Z]/.test(firstWord)) {
    return s;
  }
  return s[0].toLowerCase() + s.slice(1);
}

/** Tidy a piece of client wording for use inside curly quotes. */
function tidy(raw: string, maxLength = MAX_WORDING): string {
  let s = raw
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^["“”']+|["“”']+$/g, "")
    .trim()
    .replace(/[.,;:!?]+$/, "");
  if (s.length > maxLength) s = s.slice(0, maxLength - 1).trimEnd() + "…";
  return s;
}

/** The request sentence that contains the quote, tidied, or null when it is missing or too long. */
function sentenceForQuote(request: string, quote: string): string | null {
  if (!request) return null;
  const needle = norm(quote).replace(/[.,;:!?]+$/, "");
  if (!needle) return null;

  const { text: haystack, map } = normWithMap(request);
  const idx = haystack.indexOf(needle);
  if (idx === -1) return null;

  const start = map[idx];
  const end = map[idx + needle.length - 1] + 1;
  const sentence = sentenceSpans(request).find((s) => s.start <= start && end <= s.end);
  if (!sentence) return null;

  const wording = sentence.text.replace(/\s+/g, " ").trim().replace(/[.,;:!?]+$/, "");
  return wording.length > 0 && wording.length <= MAX_WORDING ? wording : null;
}

/**
 * The client's wording to quote for a point: its exact quote, widened to the
 * sentence that contains it when that sentence is short enough. The sentence
 * usually carries the hedge ("Maybe I also need a blog section") that made the
 * point Unclear, which makes the question easier for the client to answer.
 * Falls back to the quote itself when the request is not supplied or the
 * sentence is too long.
 */
export function wordingForQuote(request: string, quote: string): string {
  return sentenceForQuote(request, quote) ?? tidy(quote);
}

/**
 * Wording for one point. The sentence is used only when it is about this
 * point's topic: if a sentence also carries a quote from a different topic
 * ("Something modern and clean, not too expensive"), each question quotes
 * just its own words instead of repeating the whole sentence.
 */
function wordingForItem(request: string, item: Item, allItems: Item[]): string {
  const quote = tidy(item.quote ?? "");
  const sentence = sentenceForQuote(request, item.quote ?? "");
  if (!sentence) return quote;

  const haystack = norm(sentence);
  const trimmed = (q: string | null) => norm(q ?? "").replace(/[.,;:!?]+$/, "");
  const sharesWithOtherTopic = allItems.some((other) => {
    if (other.id === item.id || other.topic === item.topic) return false;
    const otherQuote = trimmed(other.quote);
    if (!otherQuote) return false;
    // Nested wording ("a blog" inside "a blog section") is not a separate thought.
    if (quotesTouch(other.quote ?? "", item.quote ?? "")) return false;
    return haystack.includes(otherQuote);
  });

  return sharesWithOtherTopic ? quote : sentence;
}

function conflictLinked(item: Item, conflicts: Conflict[]): boolean {
  const q = item.quote ?? "";
  if (!q) return false;
  return conflicts.some(
    (c) => quotesTouch(q, c.quoteA) || quotesTouch(q, c.quoteB),
  );
}

/** True when every required topic other than `topic` has a Confirmed point and nothing Unclear or Missing. */
function everyOtherTopicConfirmed(items: Item[], topic: Topic): boolean {
  return REQUIRED_TOPICS.every((t) => {
    if (t === topic) return true;
    const inTopic = items.filter((i) => i.topic === t);
    return (
      inTopic.some((i) => i.status === "confirmed") &&
      !inTopic.some((i) => i.status === "unclear" || i.status === "missing")
    );
  });
}

/** A confirmed deliverable or feature the acceptance question can point at. */
function acceptanceAnchor(items: Item[]): Item | null {
  return (
    items.find(
      (i) =>
        i.status === "confirmed" &&
        (i.category === "deliverable" || i.category === "feature") &&
        i.text.trim().length > 0 &&
        i.text.trim().length <= 90,
    ) ?? null
  );
}

function topicQuestion(
  topic: Topic,
  items: Item[],
  conflicts: Conflict[],
  request: string,
): string {
  const inTopic = items.filter((i) => i.topic === topic);
  const unclear = inTopic.filter((i) => i.status === "unclear");
  const confirmed = inTopic.filter((i) => i.status === "confirmed");

  // Prefer a point that is not one side of a conflict: the conflict question
  // already quotes those, and this question should add something new.
  const lead = unclear.find((i) => !conflictLinked(i, conflicts) && i.quote) ?? null;

  if (!lead) {
    // Missing topic (or an unclear point with no quote to show).
    if (unclear.length === 0 && everyOtherTopicConfirmed(items, topic)) {
      return `Every other topic is confirmed — ${lowerFirst(TOPIC_QUESTIONS[topic])}`;
    }
    if (unclear.length === 0 && topic === "acceptance") {
      const anchor = acceptanceAnchor(items);
      if (anchor) {
        return `You listed ${lowerFirst(anchor.text.trim())} — ${lowerFirst(TOPIC_QUESTIONS.acceptance)}`;
      }
    }
    return TOPIC_QUESTIONS[topic];
  }

  const words = wordingForItem(request, lead, items);

  if (topic === "features") {
    if (hasNegation(lead.quote ?? "") || hasNegation(words)) {
      return `You wrote “${words}” — is that a firm no, and which features are must-haves?`;
    }
    const trimmed = (q: string | null) => norm(q ?? "").replace(/[.,;:!?]+$/, "");
    const haystack = norm(words);
    const listed = unclear.filter((i) => {
      const q = trimmed(i.quote);
      return q.length > 0 && haystack.includes(q);
    }).length;
    const those = listed > 1 ? "those" : "that";
    return `You wrote “${words}” — should ${those} be included, and which other features are must-haves?`;
  }

  if (topic === "deadline") {
    const confirmedItem = confirmed.find((i) => i.quote);
    if (confirmedItem) {
      return `You wrote “${words}” as well as “${wordingForItem(
        request,
        confirmedItem,
        items,
      )}” — which date should we plan for?`;
    }
    return `You wrote “${words}” — ${QUOTED_ASKS.deadline}`;
  }

  return `You wrote “${words}” — ${QUOTED_ASKS[topic]}`;
}

/**
 * One question per conflict first, then one per open topic in priority order.
 * `request` lets the questions quote the client's own wording; without it they
 * fall back to the point quotes.
 */
export function buildQuestions(
  items: Item[],
  conflicts: Conflict[],
  request = "",
): Question[] {
  const questions: Question[] = conflicts.map((conflict) => ({
    key: `conflict:${conflict.id}`,
    kind: "conflict" as const,
    topic: null,
    conflictId: conflict.id,
    text: conflictQuestionText(conflict),
  }));

  for (const topic of QUESTION_ORDER) {
    const inTopic = items.filter((i) => i.topic === topic);
    const unclear = inTopic.filter((i) => i.status === "unclear");
    const missing = inTopic.some((i) => i.status === "missing");

    if (unclear.length === 0 && !missing) continue;

    // The topic is open only because of a verified conflict: the conflict
    // question above already asks about it, so do not ask the same thing twice.
    if (
      !missing &&
      unclear.length > 0 &&
      unclear.every((i) => conflictLinked(i, conflicts))
    ) {
      continue;
    }

    questions.push({
      key: `topic:${topic}`,
      kind: "topic",
      topic,
      text: topicQuestion(topic, items, conflicts, request),
    });
  }
  return questions;
}

export function questionText(question: Question, edits: Record<string, string> = {}): string {
  return edits[question.key] ?? question.text;
}

export function formatQuestions(
  questions: Question[],
  edits: Record<string, string> = {},
): string {
  return questions
    .map((q, index) => `${index + 1}. ${questionText(q, edits)}`)
    .join("\n");
}

