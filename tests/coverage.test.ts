import { describe, expect, test } from "vitest";
import {
  buildSegments,
  computeCoverage,
  findQuoteRanges,
  normWithMap,
  sentenceSpans,
  spanTouched,
} from "@/lib/coverage";

const items = (...quotes: (string | null)[]) =>
  quotes.map((quote, i) => ({ id: `i${i}`, quote }));

describe("normWithMap", () => {
  test("normalises text and keeps a map back to original positions", () => {
    const text = "  We  DON’T\nneed  a site.";
    const { text: normalised, map } = normWithMap(text);
    expect(normalised).toBe(" we don't need a site.");
    // The apostrophe in the original is at index 9, and maps to the normalised apostrophe.
    const normApos = normalised.indexOf("'");
    expect(map[normApos]).toBe(text.indexOf("’"));
    // Each normalised character points at a real character of the original.
    for (const idx of map) {
      expect(idx).toBeGreaterThanOrEqual(0);
      expect(idx).toBeLessThan(text.length);
    }
  });
});

describe("findQuoteRanges", () => {
  test("finds quotes across case, whitespace and curly quotes", () => {
    const text = "We’re a  bakery.\nWe DON'T need a booking system.";
    const [range] = findQuoteRanges(text, items("we don't need a booking system"));
    expect(text.slice(range.start, range.end)).toBe("We DON'T need a booking system");
  });

  test("finds every occurrence of a repeated quote", () => {
    const text = "Fast delivery is key. We promise fast delivery. Fast  delivery matters.";
    const ranges = findQuoteRanges(text, items("fast delivery"));
    expect(ranges).toHaveLength(3);
    expect(ranges.map((r) => text.slice(r.start, r.end))).toEqual([
      "Fast delivery",
      "fast delivery",
      "Fast  delivery",
    ]);
  });

  test("returns nothing for quotes that are not in the text or are empty", () => {
    expect(findQuoteRanges("Hello there.", items("goodbye", "", null))).toHaveLength(0);
  });

  test("handles quotes at the very start and very end of the text", () => {
    const text = "Need a site";
    const ranges = findQuoteRanges(text, items("need", "site"));
    expect(ranges.map((r) => text.slice(r.start, r.end))).toEqual(["Need", "site"]);
    expect(ranges[1].end).toBe(text.length);
  });
});

describe("sentences and coverage", () => {
  test("splits sentences and keeps their positions", () => {
    const text = "First sentence. Second one!\nThird?";
    const spans = sentenceSpans(text);
    expect(spans.map((s) => s.text)).toEqual(["First sentence.", "Second one!", "Third?"]);
    for (const s of spans) {
      expect(text.slice(s.start, s.end)).toBe(s.text);
    }
  });

  test("a sentence is touched when a quote overlaps it", () => {
    const text = "I need a home page. I will send photos. Budget is ₹10,000.";
    const coverage = computeCoverage(text, items("a home page", "photos"));
    expect(coverage.total).toBe(3);
    expect(coverage.touched).toBe(2);
    expect(coverage.percent).toBe(67);
    expect(coverage.sentences.map((s) => s.touched)).toEqual([true, true, false]);
  });

  test("spanTouched compares half-open intervals correctly", () => {
    const ranges = [{ start: 5, end: 10 }];
    expect(spanTouched({ start: 0, end: 5 }, ranges)).toBe(false);
    expect(spanTouched({ start: 10, end: 20 }, ranges)).toBe(false);
    expect(spanTouched({ start: 0, end: 6 }, ranges)).toBe(true);
    expect(spanTouched({ start: 9, end: 20 }, ranges)).toBe(true);
  });

  test("empty text has 100% coverage and no sentences", () => {
    const coverage = computeCoverage("", items("a quote"));
    expect(coverage.total).toBe(0);
    expect(coverage.touched).toBe(0);
    expect(coverage.percent).toBe(100);
  });
});

describe("buildSegments", () => {
  const text = "I need a Home page and a gallery. Maybe a blog would be nice. Budget is ₹10,000.";

  test("segments always rebuild the original text exactly", () => {
    const segments = buildSegments(text, items("a Home page", "a gallery", "a blog", "₹10,000"), null);
    expect(segments.map((s) => s.text).join("")).toBe(text);
  });

  test("marks the active item's piece and attaches item ids", () => {
    const segments = buildSegments(text, items("a Home page", "₹10,000"), "i1");
    const active = segments.filter((s) => s.active);
    expect(active.map((s) => s.text).join("")).toBe("₹10,000");
    expect(segments.find((s) => s.text === "a Home page")?.itemIds).toEqual(["i0"]);
  });

  test("flags sentences that no quote touches as uncovered", () => {
    const segments = buildSegments(text, items("a Home page", "a gallery", "₹10,000"), null);
    const uncovered = segments.filter((s) => s.uncovered);
    expect(uncovered.map((s) => s.text).join("")).toBe("Maybe a blog would be nice.");
  });

  test("whitespace between sentences is not flagged as uncovered", () => {
    const segments = buildSegments(text, items("a Home page", "a gallery", "a blog", "₹10,000"), null);
    expect(segments.some((s) => s.uncovered)).toBe(false);
  });

  test("overlapping quotes share a piece and prefer the active item", () => {
    const overlapping = items("a Home page and a gallery", "Home page");
    const withActiveFirst = buildSegments(text, overlapping, "i0");
    const sharedFirst = withActiveFirst.find((s) => s.text === "Home page");
    expect(sharedFirst?.itemIds).toEqual(["i0", "i1"]);
    expect(sharedFirst?.primaryId).toBe("i0");
    expect(sharedFirst?.active).toBe(true);
    expect(withActiveFirst.map((s) => s.text).join("")).toBe(text);

    const withActiveSecond = buildSegments(text, overlapping, "i1");
    const sharedSecond = withActiveSecond.find((s) => s.text === "Home page");
    expect(sharedSecond?.primaryId).toBe("i1");
    expect(sharedSecond?.active).toBe(true);
    // The rest of the larger quote stays a separate, inactive piece.
    expect(withActiveSecond.find((s) => s.text === "a ")?.active).toBe(false);

    const withoutActive = buildSegments(text, overlapping, null);
    expect(withoutActive.find((s) => s.text === "Home page")?.primaryId).toBe("i0");
    expect(withoutActive.find((s) => s.text === "Home page")?.active).toBe(false);
  });
});

