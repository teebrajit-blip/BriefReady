import type {
  Conflict,
  Item,
  RawConflict,
  RawItem,
  Topic,
  TopicAssumptions,
} from "./schema";
import type { Sample } from "./samples";
import { verifyAll } from "./analyse";

const REQUEST_TIMEOUT_MS = 45_000;

export class AnalysisError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.name = "AnalysisError";
    this.code = code;
  }
}

export type AnalysisResponse = { items: Item[]; conflicts: Conflict[] };

/**
 * Ask our own server route to analyse text. The browser never sees the AI key.
 * Friendly messages for network failures, timeouts and missing configuration.
 */
export async function requestAnalysis(text: string): Promise<AnalysisResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      const message =
        typeof data?.error === "string"
          ? data.error
          : `Analysis failed (${res.status}). Please try again.`;
      throw new AnalysisError(message, typeof data?.code === "string" ? data.code : undefined);
    }
    if (!data || !Array.isArray(data.items)) {
      throw new AnalysisError("The server sent an unexpected response. Please try again.", "BAD_RESPONSE");
    }
    return {
      items: data.items as Item[],
      conflicts: Array.isArray(data.conflicts) ? (data.conflicts as Conflict[]) : [],
    };
  } catch (e) {
    if (e instanceof AnalysisError) throw e;
    if (e instanceof Error && e.name === "AbortError") {
      throw new AnalysisError(
        "The analysis took too long. Check your connection and try again.",
        "TIMEOUT",
      );
    }
    throw new AnalysisError(
      "Couldn't reach the server. Check your internet connection and try again.",
      "NETWORK",
    );
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Demo mode: run canned AI output for a sample through the exact same
 * verification pipeline. No network call, no API key needed.
 */
export function runSampleAnalysis(sample: Sample): AnalysisResponse {
  return verifyAll(sample.ai, sample.request);
}

export function runSampleReplyAnalysis(sample: Sample): AnalysisResponse | null {
  if (!sample.reply) return null;
  return verifyAll(sample.reply.ai, sample.reply.request);
}

/** Short artificial pause so demo mode still feels like an analysis step. */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Ask the server for optional AI assumption choices for Missing or Unclear topics.
 * Only called when the user explicitly turns on the "Ask AI" switch.
 */
export async function requestAssumptions(
  text: string,
  topics: Topic[],
): Promise<TopicAssumptions[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch("/api/assume", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, topics }),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const message =
        typeof data?.error === "string"
          ? data.error
          : `Could not load AI assumptions (${res.status}).`;
      throw new AnalysisError(message, typeof data?.code === "string" ? data.code : undefined);
    }
    if (!data || !Array.isArray(data.suggestions)) {
      throw new AnalysisError("The server sent an unexpected assumptions response.", "BAD_RESPONSE");
    }
    return data.suggestions as TopicAssumptions[];
  } catch (e) {
    if (e instanceof AnalysisError) throw e;
    if (e instanceof Error && e.name === "AbortError") {
      throw new AnalysisError("Loading AI assumptions took too long. Please try again.", "TIMEOUT");
    }
    throw new AnalysisError(
      "Couldn't reach the server for AI assumptions. Check your connection and try again.",
      "NETWORK",
    );
  } finally {
    clearTimeout(timer);
  }
}

export type { RawConflict, RawItem };

