import { z } from "zod";

/**
 * The single shape of a brief point, shared by the API route, the
 * verification code, the UI and the tests.
 *
 * The AI can only ever return "confirmed" or "unclear". "missing" is
 * decided by our own code in lib/analyse.ts from a fixed checklist.
 */

export const TOPICS = [
  "pages",
  "features",
  "content",
  "design",
  "deadline",
  "budget",
  "responsibilities",
  "acceptance",
  "other",
] as const;

export type Topic = (typeof TOPICS)[number];

export const CATEGORIES = [
  "deliverable",
  "feature",
  "constraint",
  "date",
  "responsibility",
] as const;

export type Category = (typeof CATEGORIES)[number];

export type Status = "confirmed" | "unclear" | "missing";
export type Source = "request" | "client-reply" | "user-edit";

/** Topics the fixed checklist expects to hear about. "other" is never "missing". */
export const REQUIRED_TOPICS: Topic[] = TOPICS.filter(
  (t): t is Exclude<Topic, "other"> => t !== "other",
);

export const TOPIC_LABELS: Record<Topic, string> = {
  pages: "Pages",
  features: "Features",
  content: "Content",
  design: "Design",
  deadline: "Deadline",
  budget: "Budget",
  responsibilities: "Responsibilities",
  acceptance: "Acceptance",
  other: "Other",
};

export const CATEGORY_LABELS: Record<Category, string> = {
  deliverable: "Deliverable",
  feature: "Feature",
  constraint: "Constraint",
  date: "Date",
  responsibility: "Responsibility",
};

/**
 * The model occasionally repeats a topic name (most often "content") in the
 * category field. Category is presentation metadata, so map a topic-shaped
 * category to its natural category instead of failing the whole analysis.
 * Unknown categories are still rejected by the schema.
 */
const TOPIC_CATEGORY_FALLBACK: Record<Topic, Category> = {
  pages: "deliverable",
  features: "feature",
  content: "responsibility",
  design: "constraint",
  deadline: "date",
  budget: "constraint",
  responsibilities: "responsibility",
  acceptance: "responsibility",
  other: "constraint",
};

const lowerTrim = (value: unknown): unknown =>
  typeof value === "string" ? value.trim().toLowerCase() : value;

function normalizeModelItem(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const item = { ...(value as Record<string, unknown>) };

  const rawTopic = lowerTrim(item.topic);
  if (typeof rawTopic === "string" && (TOPICS as readonly string[]).includes(rawTopic)) {
    item.topic = rawTopic;
  }

  const rawCategory = lowerTrim(item.category);
  if (typeof rawCategory === "string" && (CATEGORIES as readonly string[]).includes(rawCategory)) {
    item.category = rawCategory;
  } else if (
    typeof rawCategory === "string" &&
    (TOPICS as readonly string[]).includes(rawCategory)
  ) {
    item.category = TOPIC_CATEGORY_FALLBACK[rawCategory as Topic];
  } else {
    item.category = rawCategory;
  }

  const rawStatus = lowerTrim(item.status);
  if (rawStatus === "confirmed" || rawStatus === "unclear") item.status = rawStatus;

  return item;
}

const AiItemObject = z.object({
  category: z.enum(CATEGORIES),
  topic: z.enum(TOPICS),
  text: z.string(),
  status: z.enum(["confirmed", "unclear"]),
  quote: z.string(),
});

export const AiItem = z.preprocess(normalizeModelItem, AiItemObject);

export const AiConflict = z.object({
  quoteA: z.string(),
  quoteB: z.string(),
  reason: z.string().optional(),
});

export const AiResult = z.object({
  items: z.array(AiItem),
  conflicts: z.array(AiConflict).optional().default([]),
});

export type RawItem = z.infer<typeof AiItem>;
export type RawConflict = z.infer<typeof AiConflict>;
export type AiResultData = z.infer<typeof AiResult>;

export type Item = {
  id: string;
  category: Category | null;
  topic: Topic;
  text: string;
  status: Status;
  quote: string | null;
  source: Source;
  /** True when the point was added by an accepted client reply, even after later editing. */
  fromReply?: boolean;
};

export type Conflict = {
  id: string;
  quoteA: string;
  quoteB: string;
  reason?: string;
};

export type ReplyProposalKind = "fills-missing" | "resolves-unclear" | "addition";

export type ReplyProposal = {
  id: string;
  topic: Topic;
  kind: ReplyProposalKind;
  /** Ids of current points this change would replace. */
  replaces: string[];
  /** New points from the client's reply (source: "client-reply"). */
  incoming: Item[];
};

export const AiAssumptionOption = z.object({
  category: z.enum(CATEGORIES),
  text: z.string(),
  reason: z.string().optional(),
});

export const AiTopicAssumptions = z.object({
  topic: z.enum(TOPICS),
  options: z.array(AiAssumptionOption),
});

export const AiAssumptionsResult = z.object({
  suggestions: z.array(AiTopicAssumptions),
});

export type AssumptionOption = {
  id: string;
  topic: Topic;
  category: Category;
  text: string;
  reason?: string;
};

export type TopicAssumptions = {
  topic: Topic;
  options: AssumptionOption[];
};

/**
 * A user-accepted AI suggestion saved as a proposal awaiting client approval.
 * It NEVER becomes a Confirmed item or enters the delivery checklist until the
 * client actually agrees in a reply that is verified with a real quote.
 */
export type SuggestedProposal = {
  id: string;
  questionKey: string;
  topic: Topic;
  text: string;
  reason?: string;
};

export const MAX_REQUEST_CHARS = 5000;

