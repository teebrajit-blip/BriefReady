import { norm } from "./analyse";
import type { Item } from "./schema";

/**
 * Source highlighting + coverage view.
 *
 * normWithMap lowercases and tidies the request while remembering the original
 * position of every character. Quotes are matched in the tidy text and mapped
 * back to spans in the original, so highlighting tolerates case, curly quotes
 * and line breaks without ever changing the text the user sees.
 */

export type QuoteRange = { start: number; end: number; itemId: string };

export type SentenceSpan = { text: string; start: number; end: number };
export type Sentence = SentenceSpan & { touched: boolean };

export type Coverage = {
  ranges: QuoteRange[];
  sentences: Sentence[];
  touched: number;
  total: number;
  percent: number;
};

export type TextSegment = {
  text: string;
  itemIds: string[];
  primaryId: string | null;
  active: boolean;
  /** True when the coverage view is on and no quote touches this sentence. */
  uncovered: boolean;
};

export function normWithMap(text: string): { text: string; map: number[] } {
  let out = "";
  const map: number[] = [];
  let i = 0;

  while (i < text.length) {
    const ch = text[i];

    if (/\s/.test(ch)) {
      let j = i;
      while (j < text.length && /\s/.test(text[j])) j++;
      out += " ";
      map.push(i);
      i = j;
      continue;
    }

    let n = ch.toLowerCase();
    if (ch === "‘" || ch === "’" || ch === "‚" || ch === "‛" || ch === "`" || ch === "´") {
      n = "'";
    } else if (ch === "“" || ch === "”" || ch === "„") {
      n = '"';
    }
    for (let k = 0; k < n.length; k++) map.push(i);
    out += n;
    i++;
  }

  return { text: out, map };
}

/** Original-text spans of every occurrence of every point's quote. */
export function findQuoteRanges(
  text: string,
  items: Pick<Item, "id" | "quote">[],
  maxOccurrencesPerItem = 20,
): QuoteRange[] {
  const { text: haystack, map } = normWithMap(text);
  const ranges: QuoteRange[] = [];

  for (const item of items) {
    if (!item.quote) continue;
    const needle = norm(item.quote);
    if (!needle) continue;

    let from = 0;
    for (let n = 0; n < maxOccurrencesPerItem; n++) {
      const idx = haystack.indexOf(needle, from);
      if (idx === -1) break;
      const start = map[idx];
      const end = map[idx + needle.length - 1] + 1;
      ranges.push({ start, end, itemId: item.id });
      from = idx + needle.length;
    }
  }

  return ranges;
}

/** Split the original text into sentences without losing their positions. */
export function sentenceSpans(text: string): SentenceSpan[] {
  const spans: SentenceSpan[] = [];
  const re = /[^.!?\n]+[.!?]*/g;
  let match: RegExpExecArray | null;

  while ((match = re.exec(text))) {
    const raw = match[0];
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (!/[\p{L}\p{N}]/u.test(trimmed)) continue;
    const leading = raw.length - raw.trimStart().length;
    spans.push({
      text: trimmed,
      start: match.index + leading,
      end: match.index + leading + trimmed.length,
    });
  }

  return spans;
}

export function spanTouched(
  span: { start: number; end: number },
  ranges: Pick<QuoteRange, "start" | "end">[],
): boolean {
  return ranges.some((r) => r.start < span.end && r.end > span.start);
}

export function computeCoverage(
  text: string,
  items: Pick<Item, "id" | "quote">[],
): Coverage {
  const ranges = findQuoteRanges(text, items);
  const sentences: Sentence[] = sentenceSpans(text).map((s) => ({
    ...s,
    touched: spanTouched(s, ranges),
  }));
  const total = sentences.length;
  const touched = sentences.filter((s) => s.touched).length;
  return {
    ranges,
    sentences,
    touched,
    total,
    percent: total === 0 ? 100 : Math.round((touched / total) * 100),
  };
}

/**
 * Cut the request into renderable pieces: each piece is either a highlight
 * (one or more quotes) or plain text, and knows whether an uncovered sentence
 * should be flagged when the coverage view is on.
 */
export function buildSegments(
  text: string,
  items: Pick<Item, "id" | "quote">[],
  activeId: string | null,
): TextSegment[] {
  const { ranges, sentences } = computeCoverage(text, items);

  const boundaries = new Set<number>([0, text.length]);
  for (const r of ranges) {
    boundaries.add(Math.max(0, Math.min(text.length, r.start)));
    boundaries.add(Math.max(0, Math.min(text.length, r.end)));
  }
  for (const s of sentences) {
    boundaries.add(s.start);
    boundaries.add(s.end);
  }
  const points = [...boundaries].sort((a, b) => a - b);

  const raw: TextSegment[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (b <= a) continue;

    const itemIds = [
      ...new Set(ranges.filter((r) => r.start < b && r.end > a).map((r) => r.itemId)),
    ];
    const sentence = sentences.find((s) => s.start <= a && a < s.end);
    const primaryId =
      activeId && itemIds.includes(activeId) ? activeId : (itemIds[0] ?? null);

    raw.push({
      text: text.slice(a, b),
      itemIds,
      primaryId,
      active: Boolean(activeId && itemIds.includes(activeId)),
      uncovered: sentence ? !sentence.touched : false,
    });
  }

  // Merge neighbouring pieces that render the same way.
  const merged: TextSegment[] = [];
  for (const seg of raw) {
    const last = merged[merged.length - 1];
    const same =
      last &&
      last.active === seg.active &&
      last.uncovered === seg.uncovered &&
      last.primaryId === seg.primaryId &&
      last.itemIds.length === seg.itemIds.length &&
      last.itemIds.every((id, idx) => id === seg.itemIds[idx]);
    if (same) last.text += seg.text;
    else merged.push({ ...seg });
  }
  return merged;
}

