import { setDefaultResultOrder } from "node:dns";
import { GoogleGenAI } from "@google/genai";
import { normalizeAssumptions } from "@/lib/assumptions";
import { ASSUME_SYSTEM } from "@/lib/prompt";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rateLimit";
import {
  AiAssumptionsResult,
  MAX_REQUEST_CHARS,
  TOPICS,
  type Topic,
} from "@/lib/schema";

setDefaultResultOrder("ipv4first");

const ATTEMPT_TIMEOUT_MS = 13_000;
const MAX_ATTEMPTS = 2;

let client: GoogleGenAI | null = null;
let clientKey = "";

function getClient(apiKey: string): GoogleGenAI {
  if (!client || clientKey !== apiKey) {
    client = new GoogleGenAI({ apiKey });
    clientKey = apiKey;
  }
  return client;
}

/**
 * POST /api/assume
 * Body: { "text": "original request", "topics": ["deadline", "budget"] }
 * Returns: { suggestions: TopicAssumptions[] }
 *
 * Called only when the user explicitly turns on the "Ask AI" switch.
 */
export async function POST(req: Request) {
  const limit = checkRateLimit(getClientIp(req));
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSeconds);
  }

  const body = await req.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const rawTopics = Array.isArray(body?.topics) ? body.topics : [];
  const topics = rawTopics.filter(
    (t: unknown): t is Topic =>
      typeof t === "string" && t !== "other" && (TOPICS as readonly string[]).includes(t),
  );

  if (!text || text.length > MAX_REQUEST_CHARS) {
    return Response.json(
      { error: `Paste between 1 and ${MAX_REQUEST_CHARS.toLocaleString("en-US")} characters.` },
      { status: 400 },
    );
  }
  if (topics.length === 0) {
    return Response.json({ suggestions: [] });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim();
  if (!apiKey || !model) {
    return Response.json(
      {
        error: "Live AI is not configured on this server. Using starter assumptions instead.",
        code: !apiKey ? "NO_KEY" : "NO_MODEL",
      },
      { status: 503 },
    );
  }

  const ai = getClient(apiKey);
  const prompt = `Open topics needing selectable assumptions: ${topics.join(", ")}\n\nClient request:\n${text}`;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: ASSUME_SYSTEM,
          responseMimeType: "application/json",
          httpOptions: { timeout: ATTEMPT_TIMEOUT_MS, retryOptions: { attempts: 1 } },
        },
      });

      const parsed = AiAssumptionsResult.parse(JSON.parse(res.text ?? ""));
      const suggestions = normalizeAssumptions(parsed.suggestions, topics);
      return Response.json({ suggestions });
    } catch (e) {
      const status =
        typeof e === "object" && e !== null && "status" in e
          ? Number((e as { status?: unknown }).status)
          : undefined;
      console.error(
        `[assume] attempt ${attempt + 1} failed:`,
        e instanceof Error ? e.name : "unknown error",
        Number.isFinite(status) ? `(HTTP ${status})` : "",
      );
      if (status === 400 || status === 401 || status === 403 || status === 404) break;
    }
  }

  return Response.json(
    { error: "Could not load AI assumptions right now. Please try again." },
    { status: 502 },
  );
}

