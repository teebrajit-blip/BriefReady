import { z } from "zod";
import { CATEGORIES, TOPICS } from "./schema";

/**
 * Saving to localStorage. Every read and write is wrapped in try/catch so a
 * private window, full storage or blocked storage never breaks the app.
 */
export const STORAGE_KEY = "briefready:v2";

const SavedItem = z.object({
  id: z.string(),
  category: z.enum(CATEGORIES).nullable(),
  topic: z.enum(TOPICS),
  text: z.string(),
  status: z.enum(["confirmed", "unclear", "missing"]),
  quote: z.string().nullable(),
  source: z.enum(["request", "client-reply", "user-edit"]),
  fromReply: z.boolean().optional(),
});

const SavedConflict = z.object({
  id: z.string(),
  quoteA: z.string(),
  quoteB: z.string(),
  reason: z.string().optional(),
});

const SavedProposal = z.object({
  id: z.string(),
  topic: z.enum(TOPICS),
  kind: z.enum(["fills-missing", "resolves-unclear", "addition"]),
  replaces: z.array(z.string()),
  incoming: z.array(SavedItem),
});

const SavedSuggestedProposal = z.object({
  id: z.string(),
  questionKey: z.string(),
  topic: z.enum(TOPICS),
  text: z.string(),
  reason: z.string().optional(),
});

const SavedState = z.object({
  v: z.literal(2),
  phase: z.enum(["input", "review"]),
  requestText: z.string(),
  items: z.array(SavedItem),
  conflicts: z.array(SavedConflict),
  sampleId: z.string().nullable(),
  analysisMode: z.enum(["live", "demo"]),
  activeId: z.string().nullable(),
  coverageOn: z.boolean(),
  briefOverride: z.string().nullable(),
  checked: z.record(z.string(), z.boolean()),
  /** What the user typed under each open question, keyed by question key. */
  answers: z.record(z.string(), z.string()),
  /** Verified reply changes waiting for Accept or Reject. */
  proposals: z.array(SavedProposal),
  /** Optional AI suggestions saved as proposals awaiting client confirmation. */
  suggestedProposals: z.array(SavedSuggestedProposal).optional().default([]),
});

export type SavedState = z.infer<typeof SavedState>;

export function loadState(): SavedState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = SavedState.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Returns false when the browser refuses or storage is unavailable. */
export function saveState(state: SavedState): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearState(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing else we can do; the in-memory state is still cleared.
  }
}

