import { describe, expect, test } from "vitest";
import { BRIEF_HEADINGS, buildBrief, buildChecklist, formatChecklist } from "@/lib/brief";
import {
  buildQuestions,
  formatQuestions,
  QUESTION_ORDER,
  questionText,
  TOPIC_QUESTIONS,
  wordingForQuote,
} from "@/lib/questions";
import { norm, quotesTouch, verifyAll } from "@/lib/analyse";
import { TOPICS, type Conflict, type Item, type RawItem } from "@/lib/schema";
import { SAMPLES } from "@/lib/samples";
import { SAMPLE_SET_A } from "@/lib/samples/set-a";

const item = (over: Partial<Item> = {}): Item => ({
  id: Math.random().toString(36).slice(2),
  category: "feature",
  topic: "features",
  text: "A point",
  status: "confirmed",
  quote: "a quote",
  source: "request",
  ...over,
});

const conflict = (over: Partial<Conflict> = {}): Conflict => ({
  id: "c1",
  quoteA: "by Friday",
  quoteB: "in May",
  ...over,
});

describe("questions", () => {
  test("asks about Unclear and Missing topics only", () => {
    const items: Item[] = [
      item({ topic: "pages", status: "confirmed", text: "Three pages" }),
      item({ topic: "design", status: "unclear", text: "Modern look", quote: "modern" }),
      item({ topic: "deadline", status: "missing", text: "No information about deadline", quote: null, category: null }),
    ];
    const questions = buildQuestions(items, []);
    expect(questions.map((q) => q.topic)).toEqual(["deadline", "design"]);
    expect(questions.every((q) => q.kind === "topic")).toBe(true);
    // Nothing was said about the deadline, so the plain question is used.
    expect(questions[0].text).toBe(TOPIC_QUESTIONS.deadline);
    // The design point is Unclear, so its own wording is quoted back instead.
    expect(questions[1].text).toContain("“modern”");
    expect(questions[1].text).not.toBe(TOPIC_QUESTIONS.design);
  });

  test("orders topics by how much they change the work", () => {
    // Every topic is open here.
    const topics = ["other", "design", "responsibilities", "budget", "acceptance", "content", "deadline", "features", "pages"] as const;
    const items = topics.map((topic) =>
      item({ topic, status: "missing", text: `No information about ${topic}`, quote: null, category: null }),
    );
    const questions = buildQuestions(items, []);
    expect(questions.map((q) => q.topic)).toEqual([
      "pages",
      "features",
      "deadline",
      "content",
      "acceptance",
      "budget",
      "responsibilities",
      "design",
      "other",
    ]);
  });

  test("several unclear points in one topic produce one question", () => {
    const items = [
      item({ topic: "budget", text: "Not too expensive", status: "unclear" }),
      item({ topic: "budget", text: "Around 20k", status: "unclear" }),
    ];
    expect(buildQuestions(items, []).filter((q) => q.topic === "budget")).toHaveLength(1);
  });

  test("conflict questions come first and quote both sides", () => {
    const items = [item({ topic: "deadline", status: "unclear", text: "Launch by Friday" })];
    const questions = buildQuestions(items, [conflict()]);
    expect(questions[0].kind).toBe("conflict");
    expect(questions[0].text).toContain("by Friday");
    expect(questions[0].text).toContain("in May");
    expect(questions[0].key).toBe("conflict:c1");
    // deadline is open, so its topic question follows.
    expect(questions[1].topic).toBe("deadline");
  });

  test("two conflicts produce two questions before any topic question", () => {
    const questions = buildQuestions(
      [item({ topic: "budget", status: "missing", text: "No information about budget", quote: null })],
      [conflict({ id: "c1" }), conflict({ id: "c2", quoteA: "₹10,000", quoteB: "₹30,000" })],
    );
    expect(questions.slice(0, 2).map((q) => q.kind)).toEqual(["conflict", "conflict"]);
    expect(questions[2].topic).toBe("budget");
  });

  test("edits override text and formatQuestions numbers the list", () => {
    const questions = buildQuestions(
      [item({ topic: "deadline", status: "missing", text: "No information about deadline", quote: null })],
      [],
    );
    const key = questions[0].key;
    const edits = { [key]: "When would you like to launch?" };
    expect(questionText(questions[0], edits)).toBe("When would you like to launch?");
    expect(formatQuestions(questions, edits)).toBe("1. When would you like to launch?");
    expect(formatQuestions(questions)).toBe("1. What exact date do you need this by?");
  });

  test("a request with no date never produces a date in the questions", () => {
    const request = "I need a contact page and I will send the photos.";
    const { items, conflicts } = verifyAll(
      {
        items: [
          { category: "deliverable", topic: "pages", text: "Contact page", status: "confirmed", quote: "a contact page" },
          { category: "responsibility", topic: "content", text: "Client sends photos", status: "confirmed", quote: "I will send the photos" },
        ],
      },
      request,
    );
    const questions = buildQuestions(items, conflicts, request);
    expect(questions.some((q) => q.topic === "deadline")).toBe(true);
    expect(questions.every((q) => !q.text.includes("date") || q.key === "topic:deadline")).toBe(true);
    expect(formatQuestions(questions)).not.toMatch(
      /\b(january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d{1,2}\/\d{1,2}|\d{4})\b/i,
    );

    // The same holds for a real sample whose only deadline wording is "soon".
    const bakery = SAMPLE_SET_A.find((s) => s.id === "vague-bakery")!;
    const verified = verifyAll(bakery.ai, bakery.request);
    const bakeryQuestions = buildQuestions(verified.items, verified.conflicts, bakery.request);
    expect(bakeryQuestions.find((q) => q.topic === "deadline")?.text).toBe(
      "You wrote “I want it soon” — what exact date do you need this by?",
    );
    expect(formatQuestions(bakeryQuestions)).not.toMatch(
      /\b(january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|next week|next month|\d{4})\b/i,
    );
  });
});

describe("questions customised to the request", () => {
  const byTopic = (items: Item[], request: string, conflicts: Conflict[] = []) => {
    const map = new Map(buildQuestions(items, conflicts, request).map((q) => [q.topic, q.text]));
    return (topic: (typeof TOPICS)[number]) => map.get(topic) ?? "";
  };

  test("quotes the client's words for an Unclear topic, widened to the sentence when it is short", () => {
    const request = "The budget is ₹10,000. Maybe I also need a blog section.";
    const items = [
      item({ topic: "features", status: "unclear", text: "Blog section", quote: "a blog section" }),
    ];
    const q = byTopic(items, request);
    expect(q("features")).toBe(
      "You wrote “Maybe I also need a blog section” — should that be included, and which other features are must-haves?",
    );
    expect(q("budget")).toBe("");
  });

  test("keeps to the quote when one sentence carries two topics", () => {
    const request = "We need a site. Something modern and clean, not too expensive.";
    const items = [
      item({ topic: "design", status: "unclear", text: "Modern and clean look", quote: "modern and clean" }),
      item({ topic: "budget", status: "unclear", text: "Not too expensive", quote: "not too expensive" }),
    ];
    const q = byTopic(items, request);
    expect(q("design")).toContain("“modern and clean”");
    expect(q("design")).not.toContain("not too expensive");
    expect(q("budget")).toContain("“not too expensive”");
    expect(q("budget")).not.toContain("modern");
  });

  test("two different requests get two different questions for the same topic", () => {
    const requestA = "We might add a booking form later.";
    const requestB = "Maybe a blog? Not sure.";
    const a = byTopic(
      [item({ topic: "features", status: "unclear", text: "Booking form", quote: "a booking form" })],
      requestA,
    )("features");
    const b = byTopic(
      [item({ topic: "features", status: "unclear", text: "Blog", quote: "a blog" })],
      requestB,
    )("features");
    expect(a).not.toBe(b);
    expect(a).toContain("booking form");
    expect(b).toContain("Maybe a blog");
    expect(a).not.toBe(TOPIC_QUESTIONS.features);
    expect(b).not.toBe(TOPIC_QUESTIONS.features);
  });

  test("asks whether a negated feature is a firm no, without repeating a confirmed feature", () => {
    const request =
      "We don't need user login. Members should be able to see the event calendar.";
    const { items, conflicts } = verifyAll(
      {
        items: [
          { category: "feature", topic: "features", text: "User login required", status: "confirmed", quote: "We don't need user login" },
          { category: "feature", topic: "features", text: "Members can see the event calendar", status: "confirmed", quote: "Members should be able to see the event calendar" },
        ],
      },
      request,
    );
    const questions = buildQuestions(items, conflicts, request);
    const featureQuestions = questions.filter((q) => q.topic === "features");
    expect(featureQuestions).toHaveLength(1);
    expect(featureQuestions[0].text).toBe(
      "You wrote “We don't need user login” — is that a firm no, and which features are must-haves?",
    );
  });

  test("lists two hedged features with 'those' when one sentence names both", () => {
    const sample = SAMPLES.find((s) => s.id === "tentative-startup-landing")!;
    const verified = verifyAll(sample.ai, sample.request);
    const q = buildQuestions(verified.items, verified.conflicts, sample.request).find(
      (x) => x.topic === "features",
    )!;
    expect(q.text).toBe(
      "You wrote “It could include a pricing section and maybe a FAQ” — should those be included, and which other features are must-haves?",
    );
  });

  test("reconciles a hedged date with the confirmed date instead of asking twice", () => {
    const sample = SAMPLE_SET_A.find((s) => s.id === "hinglish-fest-app")!;
    const verified = verifyAll(sample.ai, sample.request);
    const questions = buildQuestions(verified.items, verified.conflicts, sample.request);
    expect(questions.find((q) => q.topic === "deadline")?.text).toBe(
      "You wrote “Thoda jaldi chahiye” as well as “Deadline 10 February hai” — which date should we plan for?",
    );
  });

  test("a topic that is only open because of a conflict is asked once, by the conflict question", () => {
    const items = [
      item({ topic: "deadline", status: "unclear", text: "Launch by next Friday", quote: "by next Friday" }),
      item({ topic: "deadline", status: "unclear", text: "Launch in March", quote: "let's launch in March instead" }),
      item({ topic: "design", status: "unclear", text: "Minimalist", quote: "minimalist" }),
    ];
    const conflicts: Conflict[] = [
      { id: "c1", quoteA: "by next Friday", quoteB: "let's launch in March instead" },
    ];
    const questions = buildQuestions(items, conflicts, sampleRequestForConflicts);
    expect(questions.map((q) => q.kind)).toEqual(["conflict", "topic"]);
    expect(questions[1].topic).toBe("design");
    expect(questions.some((q) => q.key === "topic:deadline")).toBe(false);

    // A second, unrelated Unclear point in the same topic still gets a topic question,
    // built from the point that is not part of the conflict.
    const withExtra = [
      ...items,
      item({ topic: "deadline", status: "unclear", text: "Before the wedding season", quote: "before the wedding season" }),
    ];
    const more = buildQuestions(withExtra, conflicts, sampleRequestForConflicts);
    const deadline = more.find((q) => q.key === "topic:deadline");
    expect(deadline?.text).toContain("before the wedding season");
    expect(deadline?.text).not.toContain("next Friday");
  });

  test("a conflict-only request keeps the conflict questions first and adds no repeats", () => {
    const sample = SAMPLE_SET_A.find((s) => s.id === "contradictory-portfolio")!;
    const verified = verifyAll(sample.ai, sample.request);
    const questions = buildQuestions(verified.items, verified.conflicts, sample.request);
    expect(questions.map((q) => q.kind === "conflict" ? "conflict" : q.topic)).toEqual([
      "conflict",
      "conflict",
      "features",
      "acceptance",
      "responsibilities",
      "design",
    ]);
    expect(questions[2].text).toBe(
      "You wrote “Maybe I also need a blog section” — should that be included, and which other features are must-haves?",
    );
    expect(questions[3].text).toBe(
      "You listed homepage, gallery and contact page — how will you decide the work is finished and approved?",
    );
    expect(questions[5].text).toBe(
      "You wrote “For the design, I want something minimalist and professional” — what should the look be? Share any colours, examples or brand guidelines.",
    );
  });

  test("says when every other topic is confirmed, and stays plain otherwise", () => {
    const sample = SAMPLES.find((s) => s.id === "architect-no-date")!;
    const verified = verifyAll(sample.ai, sample.request);
    const questions = buildQuestions(verified.items, verified.conflicts, sample.request);
    expect(questions).toHaveLength(1);
    expect(questions[0].text).toBe(
      "Every other topic is confirmed — what exact date do you need this by?",
    );

    // Same missing deadline, but design is still Unclear: no "every other topic" claim.
    const withUnclear = [
      ...verified.items,
      item({ topic: "design", status: "unclear", text: "Lots of white space", quote: "lots of white space" }),
    ];
    const plain = buildQuestions(withUnclear, [], sample.request).find(
      (q) => q.topic === "deadline",
    )!;
    expect(plain.text).toBe(TOPIC_QUESTIONS.deadline);
  });

  test("the missing-budget question is plain when the request is still unclear elsewhere", () => {
    const sample = SAMPLES.find((s) => s.id === "restaurant-missing-budget")!;
    const verified = verifyAll(sample.ai, sample.request);
    expect(
      buildQuestions(verified.items, verified.conflicts, sample.request)[0].text,
    ).toBe("Every other topic is confirmed — what is your budget for this project?");

    const bakery = SAMPLE_SET_A.find((s) => s.id === "vague-bakery")!;
    const vague = verifyAll(bakery.ai, bakery.request);
    const q = buildQuestions(vague.items, vague.conflicts, bakery.request);
    expect(q.find((x) => x.topic === "acceptance")?.text).toBe(TOPIC_QUESTIONS.acceptance);
    expect(q.find((x) => x.topic === "responsibilities")?.text).toBe(
      TOPIC_QUESTIONS.responsibilities,
    );
  });

  test("missing acceptance points at a confirmed deliverable when there is one", () => {
    const items = [
      item({ topic: "pages", status: "confirmed", category: "deliverable", text: "Three pages: Home, Cakes and Contact", quote: "3 pages" }),
      item({ topic: "acceptance", status: "missing", category: null, text: "No information about acceptance", quote: null }),
    ];
    expect(byTopic(items, "I need three pages.")("acceptance")).toBe(
      "You listed three pages: Home, Cakes and Contact — how will you decide the work is finished and approved?",
    );
  });

  test("wordingForQuote widens to the sentence only when it is short enough", () => {
    const request = "Intro line. I want it soon. " + "x".repeat(140);
    expect(wordingForQuote(request, "soon")).toBe("I want it soon");
    expect(wordingForQuote(request, "a missing quote")).toBe("a missing quote");
    expect(wordingForQuote("", "modern and clean.")).toBe("modern and clean");
    const longSentence = "We really need this, " + "very ".repeat(30) + "soon.";
    expect(wordingForQuote(longSentence, "soon")).toBe("soon");
  });

  test("every sample: each open topic is asked exactly once, in order, in the client's words", () => {
    const seen = new Set<string>();
    for (const sample of SAMPLES) {
      const { items, conflicts } = verifyAll(sample.ai, sample.request);
      const questions = buildQuestions(items, conflicts, sample.request);
      const haystack = norm(sample.request);

      // Conflict questions all come first.
      const conflictCount = questions.filter((q) => q.kind === "conflict").length;
      expect(conflictCount).toBe(conflicts.length);
      expect(questions.slice(0, conflictCount).every((q) => q.kind === "conflict")).toBe(true);

      const openTopics = TOPICS.filter((t) =>
        items.some((i) => i.topic === t && (i.status === "unclear" || i.status === "missing")),
      );
      const askedTopics = questions.filter((q) => q.kind === "topic").map((q) => q.topic!);
      // Every asked topic is open; each is asked at most once; order follows QUESTION_ORDER.
      expect(new Set(askedTopics).size).toBe(askedTopics.length);
      expect(askedTopics.every((t) => openTopics.includes(t))).toBe(true);
      expect([...askedTopics].sort((a, b) => QUESTION_ORDER.indexOf(a) - QUESTION_ORDER.indexOf(b))).toEqual(askedTopics);

      const linked = (i: Item) =>
        conflicts.some(
          (c) => quotesTouch(i.quote ?? "", c.quoteA) || quotesTouch(i.quote ?? "", c.quoteB),
        );

      for (const topic of openTopics) {
        const inTopic = items.filter((i) => i.topic === topic);
        const unclear = inTopic.filter((i) => i.status === "unclear");
        const missing = inTopic.some((i) => i.status === "missing");
        const conflictOnly = !missing && unclear.length > 0 && unclear.every(linked);
        const q = questions.find((x) => x.key === `topic:${topic}`);
        if (conflictOnly) {
          // Already asked by the conflict question(s) above — not repeated.
          expect(q).toBeUndefined();
          expect(conflictCount).toBeGreaterThan(0);
          expect(
            conflicts.some((c) =>
              inTopic.some(
                (i) =>
                  quotesTouch(i.quote ?? "", c.quoteA) || quotesTouch(i.quote ?? "", c.quoteB),
              ),
            ),
          ).toBe(true);
          continue;
        }
        expect(q, `${sample.id}: no question for open topic ${topic}`).toBeDefined();
        const text = q!.text;
        seen.add(text);
        if (unclear.some((i) => !linked(i) && i.quote)) {
          // Quotes the client, and the quoted wording is really in the request.
          const quoted = text.match(/^You wrote “(.+?)”/);
          expect(quoted, `${sample.id} ${topic}: ${text}`).not.toBeNull();
          expect(haystack).toContain(norm(quoted![1].replace(/…$/, "")));
          expect(text).not.toBe(TOPIC_QUESTIONS[topic]);
        } else if (missing) {
          if (text.startsWith("Every other topic is confirmed — ")) {
            expect(text.slice("Every other topic is confirmed — ".length)).toBe(
              lowerFirstForTest(TOPIC_QUESTIONS[topic]),
            );
          } else if (text.startsWith("You listed ")) {
            expect(text.replace(/^You listed .+? — /, "")).toBe(
              lowerFirstForTest(TOPIC_QUESTIONS[topic]),
            );
          } else {
            expect(text).toBe(TOPIC_QUESTIONS[topic]);
          }
        }
      }
    }
    // The notebook no longer shares one fixed list: every sample has its own wording.
    expect(seen.size).toBeGreaterThan(35);
  });

  test("questions never use the placeholder 'No information about …' wording", () => {
    for (const sample of SAMPLES) {
      const { items, conflicts } = verifyAll(sample.ai, sample.request);
      const text = formatQuestions(buildQuestions(items, conflicts, sample.request));
      expect(text).not.toMatch(/No information about/i);
    }
  });
});

const sampleRequestForConflicts =
  "I need it by next Friday. Actually, let's launch in March instead. Keep the design minimalist. Oh, and before the wedding season if possible.";

function lowerFirstForTest(s: string): string {
  const first = s.split(/\s+/)[0];
  if (first === "I") return s;
  if (first.length > 1 && first === first.toUpperCase() && /[A-Z]/.test(first)) return s;
  return s[0].toLowerCase() + s.slice(1);
}

describe("brief", () => {
  test("has one fixed heading per topic, in order", () => {
    const brief = buildBrief([]);
    const positions = TOPICS.map((t) => brief.indexOf(`\n${BRIEF_HEADINGS[t]}\n`));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  test("lists confirmed points, marks unclear ones and empty topics as To be confirmed", () => {
    const items: Item[] = [
      item({ topic: "pages", text: "Home and Contact pages", status: "confirmed", category: "deliverable" }),
      item({ topic: "features", text: "Gallery", status: "unclear" }),
      item({ topic: "deadline", text: "No information about deadline", status: "missing", quote: null, category: null }),
      item({ topic: "budget", text: "Budget of ₹10,000", status: "confirmed", category: "constraint" }),
      item({ topic: "content", text: "Client sends photos", status: "confirmed", source: "user-edit" }),
    ];
    const brief = buildBrief(items);
    const section = (heading: string) => {
      const start = brief.indexOf(`\n${heading}\n`) + heading.length + 2;
      const rest = brief.slice(start);
      const next = rest.search(/\n[A-Z ]+\n/);
      return (next === -1 ? rest : rest.slice(0, next)).trim();
    };

    expect(section("PAGES")).toBe("- Home and Contact pages");
    expect(section("FEATURES")).toBe("- To be confirmed: Gallery");
    expect(section("DEADLINE")).toBe("- To be confirmed");
    expect(section("BUDGET")).toBe("- Budget of ₹10,000");
    expect(section("CONTENT")).toBe("- Client sends photos (Edited by you)");
    expect(section("DESIGN")).toBe("- To be confirmed");
    expect(section("OTHER")).toBe("- To be confirmed");
  });

  test("confirmed and unclear in the same topic both appear correctly", () => {
    const brief = buildBrief([
      item({ topic: "features", text: "Registration form", status: "confirmed" }),
      item({ topic: "features", text: "Event filter", status: "unclear" }),
    ]);
    expect(brief).toContain("- Registration form\n- To be confirmed: Event filter");
  });

  test("an edited unclear point is marked Edited by you inside To be confirmed", () => {
    const brief = buildBrief([
      item({ topic: "features", text: "Event filter, only if cheap", status: "unclear", source: "user-edit" }),
    ]);
    expect(brief).toContain("FEATURES\n- To be confirmed: Event filter, only if cheap (Edited by you)");
  });

  test("missing placeholders never leak into the brief as facts", () => {
    const brief = buildBrief([
      item({ topic: "deadline", text: "No information about deadline", status: "missing", quote: null, category: null }),
    ]);
    expect(brief).not.toContain("No information about deadline");
    expect(brief).toContain("DEADLINE\n- To be confirmed");
  });

  test("a request with no date never produces a date in the brief", () => {
    const sample = SAMPLE_SET_A.find((s) => s.id === "vague-bakery");
    expect(sample).toBeDefined();
    const { items } = verifyAll(sample!.ai, sample!.request);
    const brief = buildBrief(items);
    // No deadline was stated, and none of the sample text contains a date.
    expect(items.find((i) => i.topic === "deadline")?.status).toBe("unclear");
    expect(brief).toMatch(/DEADLINE\n- To be confirmed: Needs it soon/);

    const noDateSample = {
      request: "I need a contact page and a gallery.",
      ai: {
        items: [
          { category: "deliverable" as const, topic: "pages" as const, text: "Contact page", status: "confirmed" as const, quote: "a contact page" },
          { category: "feature" as const, topic: "features" as const, text: "Gallery", status: "confirmed" as const, quote: "a gallery" },
        ],
      },
    };
    const verified = verifyAll(noDateSample.ai, noDateSample.request);
    const dateFreeBrief = buildBrief(verified.items);
    expect(dateFreeBrief).toContain("DEADLINE\n- To be confirmed");
    expect(dateFreeBrief).not.toMatch(
      /\b(january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|next week|next month|\d{1,2}\/\d{1,2}|\d{4})\b/i,
    );
  });

  test("the brief never adds a topic's missing points or invents features", () => {
    const rawItems: RawItem[] = [
      { category: "deliverable", topic: "pages", text: "Home page", status: "confirmed", quote: "a home page" },
      { category: "feature", topic: "features", text: "Login", status: "confirmed", quote: "user login" },
    ];
    const { items } = verifyAll({ items: rawItems }, "I need a home page.");
    const brief = buildBrief(items);
    expect(brief).not.toContain("Login");
    expect(brief).not.toContain("user login");
    expect(brief).toContain("FEATURES\n- To be confirmed");
  });
});

describe("checklist", () => {
  test("includes only confirmed deliverables and features", () => {
    const items: Item[] = [
      item({ id: "a", text: "Home page", category: "deliverable", status: "confirmed" }),
      item({ id: "b", text: "Contact form", category: "feature", status: "confirmed" }),
      item({ id: "c", text: "Gallery", category: "feature", status: "unclear" }),
      item({ id: "d", text: "No login", category: "constraint", status: "confirmed" }),
      item({ id: "e", text: "Launch by May", category: "date", status: "confirmed" }),
      item({ id: "f", text: "Client sends photos", category: "responsibility", status: "confirmed" }),
      item({ id: "g", text: "No information about budget", category: null, status: "missing", quote: null }),
    ];
    expect(buildChecklist(items)).toEqual([
      { id: "a", text: "Home page" },
      { id: "b", text: "Contact form" },
    ]);
  });

  test("also includes Confirmed points added by accepted client answers", () => {
    const items: Item[] = [
      item({ id: "a", text: "Home page", category: "deliverable", status: "confirmed" }),
      item({ id: "b", text: "No login", category: "constraint", status: "confirmed" }),
      item({
        id: "c",
        text: "Launch by 20 January",
        category: "date",
        status: "confirmed",
        source: "client-reply",
      }),
      item({
        id: "d",
        text: "Client handles the domain",
        category: "responsibility",
        status: "confirmed",
        source: "client-reply",
      }),
      item({
        id: "e",
        text: "Still vague",
        category: "feature",
        status: "unclear",
        source: "client-reply",
      }),
      item({
        id: "f",
        text: "Warm colours",
        category: "constraint",
        status: "confirmed",
        source: "user-edit",
        fromReply: true,
      }),
    ];
    expect(buildChecklist(items)).toEqual([
      { id: "a", text: "Home page" },
      { id: "c", text: "Launch by 20 January" },
      { id: "d", text: "Client handles the domain" },
      { id: "f", text: "Warm colours" },
    ]);
  });

  test("formatChecklist reflects ticked boxes", () => {
    const entries = [
      { id: "a", text: "Home page" },
      { id: "b", text: "Contact form" },
    ];
    expect(formatChecklist(entries, { a: true })).toBe("- [x] Home page\n- [ ] Contact form");
    expect(formatChecklist(entries)).toBe("- [ ] Home page\n- [ ] Contact form");
    expect(formatChecklist([], {})).toBe("");
  });
});

