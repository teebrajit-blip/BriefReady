import type { RawConflict, RawItem, Topic } from "../schema";

/**
 * The test notebook.
 *
 * Every sample is a realistic request plus the raw output a language model
 * would return for it. Demo mode runs that canned output through the real
 * verification code (lib/analyse.ts), so nothing is faked about the labels:
 * they are produced by the same rules as live analysis.
 *
 * `expected` records the labels we expect after verification.
 * tests/samples.test.ts checks every sample against its expectations, so the
 * notebook cannot silently drift.
 */

export type SampleTrait =
  | "vague"
  | "tentative"
  | "contradiction"
  | "hinglish"
  | "typos"
  | "hostile"
  | "negation"
  | "well-specified";

export const TRAIT_LABELS: Record<SampleTrait, string> = {
  vague: "Vague",
  tentative: "Tentative",
  contradiction: "Contradiction",
  hinglish: "Hinglish",
  typos: "Typos",
  hostile: "Hostile line",
  negation: "Negation",
  "well-specified": "Well specified",
};

export type ExpectedLabels = {
  /** Topics that must have at least one Confirmed point. */
  confirmedTopics: Topic[];
  /** Topics that must have at least one Unclear point. */
  unclearTopics: Topic[];
  /** The exact set of important topics with no point at all. */
  missingTopics: Topic[];
  /** Exact number of verified conflict pairs. */
  conflicts: number;
};

export type DemoReply = {
  request: string;
  ai: { items: RawItem[]; conflicts?: RawConflict[] };
};

export type Sample = {
  id: string;
  title: string;
  blurb: string;
  traits: SampleTrait[];
  /** Featured on the landing page for a one-click demo. */
  demo: boolean;
  request: string;
  expected: ExpectedLabels;
  ai: { items: RawItem[]; conflicts?: RawConflict[] };
  reply?: DemoReply;
};

