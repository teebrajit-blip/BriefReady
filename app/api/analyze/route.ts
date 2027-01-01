import { setDefaultResultOrder } from "node:dns";
import { GoogleGenAI } from "@google/genai";
import { verifyAll } from "@/lib/analyse";
import { SYSTEM } from "@/lib/prompt";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rateLimit";
import { AiResult, MAX_REQUEST_CHARS } from "@/lib/schema";

// On machines where IPv6 is advertised but does not actually route, waiting
// for IPv6 first makes every provider call stall until the client times out.
// Trying IPv4 first keeps live analysis responsive there; IPv6-only networks
// still work because Node falls back when no IPv4 address exists.
setDefaultResultOrder("ipv4first");

/** One provider call may take this long before we give up and try again. */
const ATTEMPT_TIMEOUT_MS = 13_000;
/** Transient 429/503 bursts on the free tier are common; a short backoff usually clears them. */
const MAX_ATTEMPTS = 3;
const BACKOFF_MS = [400, 900];

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Safe error summary for logs: never includes request text, prompts, output or keys. */
function safeErrorSummary(e: unknown): string {
  const parts = [e instanceof Error ? e.name : "unknown error"];
  if (typeof e === "object" && e !== null) {
    if ("status" in e) {
      const status = Number((e as { status?: unknown }).status);
      if (Number.isFinite(status) && status > 0) parts.push(`HTTP ${status}`);
    }
    if ("code" in e) {
      const code = (e as { code?: unknown }).code;
      if (typeof code === "string" && /^[A-Z0-9_:-]+$/i.test(code)) parts.push(`code ${code}`);
    }
  }
  return parts.join(" ");
}

function schemaIssueSummary(error: {
  issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; code: string }>;
}): string {
  const shown = error.issues
    .slice(0, 5)
    .map((issue) => `${issue.path.join(".") || "(root)"}:${issue.code}`);
  const more = error.issues.length > shown.length ? ` +${error.issues.length - shown.length} more` : "";
  return `${shown.join(", ")}${more}`;
}

function isPermanentStatus(status: number | undefined): boolean {
  return status === 400 || status === 401 || status === 403 || status === 404;
}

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
 * POST /api/analyze
 * Body: { "text": "the project request or client reply" }
 * Returns: { items, conflicts } after server-side verification.
 *
 * The API key never leaves the server. Request text is never logged.
 */
export async function POST(req: Request) {
  const limit = checkRateLimit(getClientIp(req));
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSeconds);
  }

  const body = await req.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";

  if (!text || text.length > MAX_REQUEST_CHARS) {
    return Response.json(
      { error: `Paste between 1 and ${MAX_REQUEST_CHARS.toLocaleString("en-US")} characters.` },
      { status: 400 },
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return Response.json(
      {
        error:
          "Live AI analysis is not configured on this server. Add GEMINI_API_KEY, or open a sample request in demo mode.",
        code: "NO_KEY",
      },
      { status: 503 },
    );
  }

  const model = process.env.GEMINI_MODEL?.trim();
  if (!model) {
    return Response.json(
      {
        error:
          "GEMINI_MODEL is not set on this server. Add a current model name from the Gemini docs, or open a sample request in demo mode.",
        code: "NO_MODEL",
      },
      { status: 503 },
    );
  }

  const ai = getClient(apiKey);

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: text,
        config: {
          systemInstruction: SYSTEM,
          responseMimeType: "application/json",
          // The SDK's own retries plus our loop could outlast the browser's
          // 45 s timeout. Turn SDK retries off, cap each attempt, and let the
          // loop below decide whether another attempt makes sense.
          httpOptions: { timeout: ATTEMPT_TIMEOUT_MS, retryOptions: { attempts: 1 } },
        },
      });

      const raw = res.text ?? "";
      let json: unknown;
      try {
        json = JSON.parse(raw);
      } catch {
        // Do not log the response text: it can contain quotes from the request.
        console.error(`[analyze] attempt ${attempt + 1} failed: invalid JSON (${raw.length} chars)`);
        if (attempt < MAX_ATTEMPTS - 1) await wait(BACKOFF_MS[attempt] ?? 900);
        continue;
      }

      const parsed = AiResult.safeParse(json);
      if (!parsed.success) {
        // Paths, codes and enum details only; never values, quotes or text.
        console.error(
          `[analyze] attempt ${attempt + 1} failed: schema validation (${schemaIssueSummary(parsed.error)})`,
        );
        if (attempt < MAX_ATTEMPTS - 1) await wait(BACKOFF_MS[attempt] ?? 900);
        continue;
      }

      // Verification happens here on the server, after the model answers.
      return Response.json(verifyAll(parsed.data, text));
    } catch (e) {
      const status =
        typeof e === "object" && e !== null && "status" in e
          ? Number((e as { status?: unknown }).status)
          : undefined;
      console.error(`[analyze] attempt ${attempt + 1} failed: ${safeErrorSummary(e)}`);
      // A bad key, unknown model or rejected request will not fix itself on retry.
      if (isPermanentStatus(status)) break;
      if (attempt < MAX_ATTEMPTS - 1) await wait(BACKOFF_MS[attempt] ?? 900);
    }
  }

  return Response.json({ error: "Analysis failed. Please try again." }, { status: 502 });
}

