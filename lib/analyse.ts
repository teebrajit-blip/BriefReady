import { newId } from "./id";
import {
  REQUIRED_TOPICS,
  type Conflict,
  type Item,
  type RawConflict,
  type RawItem,
} from "./schema";

/**
 * Verification layer — the most important code in BriefReady.
 *
 * The AI proposes points; this file decides which ones survive:
 *  1. Remove invented quotes. A point whose quote is not in the request is dropped.
 *  2. Downgrade doubtful points to "unclear" (tentative wording, vague words,
 *     a negated quote paired with a positive claim, or a verified conflict).
 *  3. Add "missing" points for every important topic the request never mentions.
 */

/** Lowercase, straighten quotes and collapse whitespace so quotes can be compared fairly. */
export const norm = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[‘’‚‛`´]/g, "'")
    .replace(/[“”„]/g, '"')
    .replace(/\s+/g, " ")
    .trim();

/** Wording that makes a requirement tentative or still undecided. */
export const TENTATIVE =
  /\b(maybe|might|possibly|perhaps|if possible|not sure|ideally|probably|tentative|flexible|can we|could we|would like|i think|we think|hopefully|something like|shayad|shayd|agar ho sake|ho sake to|socha hai|lagta hai|undecided|tbd|tbc|to be (?:decided|confirmed|finali[sz]ed|fixed|settled|determined|agreed)|(?:not|isn'?t|is not|aren'?t|are not|hasn'?t|has not|haven'?t|have not|wasn'?t|was not|weren'?t|were not)\s+(?:yet\s+|really\s+|fully\s+)?(?:decided|confirmed|finali[sz]ed|fixed|settled|determined|agreed)|yet to be (?:decided|confirmed|finali[sz]ed|fixed|settled|determined|agreed))\b/i;

/** Words that sound like a requirement but cannot be checked or built as stated. */
export const VAGUE =
  /\b(modern|simple|asap|quickly|soon|nice|clean|professional|user[- ]friendly|attractive|beautiful|sleek|fresh|minimal|good[- ]looking|latest|best|fast|cheap|affordable|reasonable|jaldi|thoda|thodi|koi bhi|kuch bhi|achha|accha|badhiya)\b/i;

const NEGATION =
  /\b(no|not|never|without|none|nothing|neither|nor|cannot|can't|don't|doesn't|isn't|aren't|won't|shouldn't|mustn't|needn't|dont|doesnt|isnt|arent|wont|cant|nahi|nahin|mat|bina)\b|n't\b/i;

/** A design/colour reference is not a requirement for the client to supply content. */
const DESIGN_MENTION =
  /\b(colours?|colors?|palette|fonts?|typography|styles?|styling|themes?|visual|design|brand(?:ing)?|look)\b/i;
const CONTENT_MENTION =
  /\b(send|sends|sending|provide|provides|providing|supply|supplies|supplying|share|shares|sharing|give|gives|giving|upload|uploads|uploading|write|writes|writing|reuse|reusing|copy|text|photos?|images?|pictures?|logo|logos|videos?|documents?|files?|descriptions?|prices?|menus?|content)\b/i;

/** True when the text contains a negating word (ignoring the phrase "not only"). */
export function hasNegation(s: string): boolean {
  return NEGATION.test(s.replace(/\bnot only\b/gi, " "));
}

/** True when one verified quote overlaps another (used to link conflicts to points). */
export function quotesTouch(a: string, b: string): boolean {
  const x = norm(a);
  const y = norm(b);
  if (!x || !y) return false;
  return x.includes(y) || y.includes(x);
}

/**
 * Keep only conflict pairs where BOTH quotes really exist in the request,
 * where the two quotes are different, and where neither quote contains the other.
 */
export function verifyConflicts(
  rawConflicts: RawConflict[] | undefined,
  request: string,
): Conflict[] {
  const haystack = norm(request);
  const seen = new Set<string>();
  const out: Conflict[] = [];

  for (const c of rawConflicts ?? []) {
    const quoteA = (c.quoteA ?? "").trim();
    const quoteB = (c.quoteB ?? "").trim();
    const a = norm(quoteA);
    const b = norm(quoteB);
    if (!a || !b || a === b) continue;
    if (!haystack.includes(a) || !haystack.includes(b)) continue;
    if (a.includes(b) || b.includes(a)) continue;

    const key = [a, b].sort().join(" ||| ");
    if (seen.has(key)) continue;
    seen.add(key);

    const reason = c.reason?.trim();
    out.push({
      id: newId(),
      quoteA,
      quoteB,
      ...(reason ? { reason: reason.slice(0, 200) } : {}),
    });
  }
  return out;
}

/**
 * Verify AI points against the request text and add missing topics.
 * `conflicts` must be the output of verifyConflicts (already verified).
 */
export function analyse(
  raw: RawItem[],
  request: string,
  conflicts: Conflict[] = [],
): Item[] {
  const haystack = norm(request);
  const sentences = request
    .split(/(?<=[.!?])\s+|\n+/)
    .map(norm)
    .filter(Boolean);

  const seen = new Set<string>();
  const found: Item[] = [];

  for (const i of raw) {
    const rawQuote = (i.quote ?? "").trim();
    const quote = norm(rawQuote);
    const text = (i.text ?? "").replace(/\s+/g, " ").trim().slice(0, 400);

    // 1. Invented quotes (or empty points) are dropped.
    if (!quote || !text) continue;
    if (!haystack.includes(quote)) continue;

    // A quote that only mentions colours or style from a reference is a
    // design point, not a requirement for the client to provide content.
    if (i.topic === "content" && DESIGN_MENTION.test(quote) && !CONTENT_MENTION.test(quote)) {
      continue;
    }

    const key = `${i.topic}::${quote}::${text.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);

    // 2. Anything doubtful cannot stay confirmed.
    const sentence = sentences.find((s) => s.includes(quote)) ?? quote;
    const clause = sentence.split(/[,;:]|\bbut\b/).find((c) => c.includes(quote)) ?? quote;
    const negatedMismatch = hasNegation(clause) && !hasNegation(text);
    const inConflict = conflicts.some(
      (c) => quotesTouch(rawQuote, c.quoteA) || quotesTouch(rawQuote, c.quoteB),
    );
    const doubtful =
      TENTATIVE.test(sentence) ||
      TENTATIVE.test(quote) ||
      VAGUE.test(quote) ||
      negatedMismatch ||
      inConflict;

    found.push({
      id: newId(),
      category: i.category,
      topic: i.topic,
      text,
      status: i.status === "unclear" || doubtful ? "unclear" : "confirmed",
      quote: rawQuote,
      source: "request",
    });
  }

  // 3. A fixed checklist finds what nobody mentioned.
  const missing: Item[] = REQUIRED_TOPICS.filter(
    (t) => !found.some((i) => i.topic === t),
  ).map((t) => ({
    id: newId(),
    category: null,
    topic: t,
    text: `No information about ${t}`,
    status: "missing",
    quote: null,
    source: "request",
  }));

  return [...found, ...missing];
}

/** Run both verification steps on a raw AI result. Used by the API route, demo mode and tests. */
export function verifyAll(
  raw: { items: RawItem[]; conflicts?: RawConflict[] },
  request: string,
): { items: Item[]; conflicts: Conflict[] } {
  const conflicts = verifyConflicts(raw.conflicts, request);
  const items = analyse(raw.items, request, conflicts);
  return { items, conflicts };
}

