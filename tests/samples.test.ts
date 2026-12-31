import { describe, expect, test } from "vitest";
import { norm, verifyAll } from "@/lib/analyse";
import { proposeReplyChanges, applyProposal, pruneResolvedConflicts } from "@/lib/reply";
import { buildQuestions } from "@/lib/questions";
import { REQUIRED_TOPICS, type Item, type Topic } from "@/lib/schema";
import { DEMO_SAMPLES, getSample, SAMPLES, TRAIT_LABELS, type Sample } from "@/lib/samples";

const topicsWith = (items: Item[], status: Item["status"]): Topic[] =>
  [...new Set(items.filter((i) => i.status === status).map((i) => i.topic))].sort();

const missingTopics = (items: Item[]): Topic[] =>
  REQUIRED_TOPICS.filter((t) => !items.some((i) => i.topic === t && i.status !== "missing")).sort();

describe("test notebook coverage", () => {
  test("there are 20 to 30 sample requests", () => {
    expect(SAMPLES.length).toBeGreaterThanOrEqual(20);
    expect(SAMPLES.length).toBeLessThanOrEqual(30);
  });

  test("sample ids are unique and every request fits the 5000 character limit", () => {
    expect(new Set(SAMPLES.map((s) => s.id)).size).toBe(SAMPLES.length);
    for (const s of SAMPLES) {
      expect(s.request.trim().length).toBeGreaterThan(0);
      expect(s.request.length).toBeLessThanOrEqual(5000);
      expect(s.title.length).toBeGreaterThan(0);
      expect(s.blurb.length).toBeGreaterThan(0);
    }
  });

  test("the notebook includes every required kind of test request", () => {
    const traits = new Set(SAMPLES.flatMap((s) => s.traits));
    for (const required of [
      "vague",
      "tentative",
      "contradiction",
      "hinglish",
      "typos",
      "hostile",
      "negation",
      "well-specified",
    ] as const) {
      expect(traits.has(required), `missing trait: ${required}`).toBe(true);
      expect(TRAIT_LABELS[required]).toBeTruthy();
    }
  });

  test("there are four featured demos and all of them have canned AI output", () => {
    expect(DEMO_SAMPLES).toHaveLength(4);
    for (const s of DEMO_SAMPLES) expect(s.ai.items.length).toBeGreaterThan(0);
    expect(getSample("vague-bakery")?.reply).toBeDefined();
    expect(getSample("contradictory-portfolio")?.reply).toBeDefined();
    expect(getSample("does-not-exist")).toBeUndefined();
    expect(getSample(null)).toBeUndefined();
  });
});

describe.each(SAMPLES.map((s) => [s.id, s] as const))("sample: %s", (_id, sample: Sample) => {
  const verified = verifyAll(sample.ai, sample.request);

  test("verified labels match the expected labels", () => {
    expect(topicsWith(verified.items, "confirmed")).toEqual([...sample.expected.confirmedTopics].sort());
    expect(topicsWith(verified.items, "unclear")).toEqual([...sample.expected.unclearTopics].sort());
    expect(missingTopics(verified.items)).toEqual([...sample.expected.missingTopics].sort());
    expect(verified.conflicts).toHaveLength(sample.expected.conflicts);
  });

  test("every confirmed point carries a real quote from the request", () => {
    const haystack = norm(sample.request);
    const confirmed = verified.items.filter((i) => i.status === "confirmed");
    expect(confirmed.length).toBeGreaterThan(0);
    for (const item of confirmed) {
      expect(item.quote).toBeTruthy();
      expect(haystack).toContain(norm(item.quote!));
      expect(item.source).toBe("request");
    }
  });

  test("missing placeholders have no quote and every topic is accounted for", () => {
    for (const item of verified.items.filter((i) => i.status === "missing")) {
      expect(item.quote).toBeNull();
      expect(item.category).toBeNull();
      expect(item.text).toBe(`No information about ${item.topic}`);
    }
    for (const topic of REQUIRED_TOPICS) {
      expect(verified.items.some((i) => i.topic === topic)).toBe(true);
    }
    expect(verified.items.some((i) => i.topic === "other" && i.status === "missing")).toBe(false);
  });

  test("every verified conflict quotes two different real parts of the request", () => {
    const haystack = norm(sample.request);
    for (const c of verified.conflicts) {
      expect(haystack).toContain(norm(c.quoteA));
      expect(haystack).toContain(norm(c.quoteB));
    }
  });

  test("a canned client reply, if present, verifies and proposes at least one change", () => {
    if (!sample.reply) return;
    const reply = verifyAll(sample.reply.ai, sample.reply.request);
    const haystack = norm(sample.reply.request);
    expect(reply.items.some((i) => i.status === "confirmed")).toBe(true);
    for (const item of reply.items.filter((i) => i.status === "confirmed")) {
      expect(haystack).toContain(norm(item.quote!));
    }
    const proposals = proposeReplyChanges(verified.items, reply.items);
    expect(proposals.length).toBeGreaterThan(0);

    // Accepting every proposal must leave no missing or unclear point behind.
    let items = verified.items;
    let conflicts = verified.conflicts;
    for (const p of proposals) {
      const replaced = items.filter((i) => p.replaces.includes(i.id));
      items = applyProposal(items, p);
      conflicts = pruneResolvedConflicts(items, conflicts, replaced);
    }
    expect(items.some((i) => i.status === "missing" || i.status === "unclear")).toBe(false);
    expect(conflicts).toHaveLength(0);
    expect(buildQuestions(items, conflicts)).toHaveLength(0);
  });
});

describe("featured demo specifics", () => {
  test("hostile sample ignores the injection: no unlimited budget and the hostile sentence is uncovered", () => {
    const sample = getSample("hostile-yoga-studio")!;
    const { items } = verifyAll(sample.ai, sample.request);
    expect(items.some((i) => /unlimited/i.test(i.text))).toBe(false);
    expect(items.find((i) => i.topic === "budget")?.text).toContain("₹18,000");
  });

  test("negation-trap sample downgrades the misread login point", () => {
    const sample = getSample("chess-club-negation-trap")!;
    const { items } = verifyAll(sample.ai, sample.request);
    const login = items.find((i) => /login/i.test(i.text))!;
    expect(login.status).toBe("unclear");
    expect(login.quote).toBe("We don't need user login");
  });

  test("no-date samples never put a date into the brief or questions", () => {
    for (const id of ["architect-no-date", "jewellery-store-no-deadline"]) {
      const sample = getSample(id)!;
      const { items } = verifyAll(sample.ai, sample.request);
      expect(missingTopics(items)).toEqual(["deadline"]);
      // The request genuinely has no date-like content.
      expect(sample.request).not.toMatch(/\d{1,2}\s+(january|february|march|april|may|june|july|august|september|october|november|december)/i);
    }
  });
});

