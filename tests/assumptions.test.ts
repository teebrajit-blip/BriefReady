import { describe, expect, test } from "vitest";
import {
  buildPresetAssumptions,
  buildTopicPresets,
  formatSuggestionQuestion,
  getOpenTopics,
  normalizeAssumptions,
} from "../lib/assumptions";
import { buildBrief, buildChecklist } from "../lib/brief";
import { buildQuestions, formatQuestions } from "../lib/questions";
import type { Item, SuggestedProposal } from "../lib/schema";

const baseItems: Item[] = [
  {
    id: "p1",
    category: "deliverable",
    topic: "pages",
    text: "Home page",
    status: "confirmed",
    quote: "Home page",
    source: "request",
  },
  {
    id: "u1",
    category: "feature",
    topic: "features",
    text: "Maybe a blog",
    status: "unclear",
    quote: "maybe a blog",
    source: "request",
  },
  {
    id: "m1",
    category: null,
    topic: "deadline",
    text: "No information about deadline",
    status: "missing",
    quote: null,
    source: "request",
  },
];

describe("Suggest an answer proposals", () => {
  test("getOpenTopics returns missing and unclear topics and skips confirmed-only topics", () => {
    const open = getOpenTopics(baseItems);
    expect(open).toContain("features");
    expect(open).toContain("deadline");
    expect(open).not.toContain("pages");
  });

  test("buildTopicPresets returns multiple options for deadline and tailors bakery pages", () => {
    const deadlineGroup = buildTopicPresets("deadline", "Need a simple website.");
    expect(deadlineGroup).not.toBeNull();
    expect(deadlineGroup!.options.length).toBeGreaterThanOrEqual(2);

    const bakeryPages = buildTopicPresets("pages", "I need a simple bakery website.");
    expect(bakeryPages!.options[0].text.toLowerCase()).toContain("menu");

    const allGroups = buildPresetAssumptions(baseItems, "Need a website.");
    expect(allGroups.some((g) => g.topic === "deadline")).toBe(true);
  });

  test("normalizeAssumptions drops disallowed topics, empties, and caps at 3 options", () => {
    const out = normalizeAssumptions(
      [
        {
          topic: "other",
          options: [{ category: "feature", text: "Should be dropped" }],
        },
        {
          topic: "deadline",
          options: [
            { category: "date", text: "   " },
            { category: "date", text: "Option 1" },
            { category: "date", text: "option 1" },
            { category: "date", text: "Option 2" },
            { category: "date", text: "Option 3" },
            { category: "date", text: "Option 4" },
          ],
        },
      ],
      ["deadline"],
    );
    expect(out).toHaveLength(1);
    expect(out[0].options.map((o) => o.text)).toEqual(["Option 1", "Option 2", "Option 3"]);
  });

  test("formatSuggestionQuestion creates a ready-to-copy yes/no prompt", () => {
    expect(formatSuggestionQuestion("2 weeks")).toBe("We suggest 2 weeks. Does that work?");
    expect(formatSuggestionQuestion("Target launch in 2 weeks.")).toBe(
      "We suggest target launch in 2 weeks. Does that work?",
    );
  });

  test("accepted proposal keeps brief as To be confirmed, stays out of checklist, and keeps question open", () => {
    const proposals: SuggestedProposal[] = [
      {
        id: "prop-1",
        questionKey: "topic:deadline",
        topic: "deadline",
        text: "2 weeks",
        reason: "Typical timeline",
      },
    ];

    const brief = buildBrief(baseItems, proposals);
    expect(brief).toContain("To be confirmed (Proposed, awaiting client: 2 weeks)");

    // Proposals NEVER enter the checklist or Confirmed items.
    const checklist = buildChecklist(baseItems);
    expect(checklist.some((c) => c.text.includes("2 weeks"))).toBe(false);

    // Question stays open and formats with the proposal wording when copied.
    const questions = buildQuestions(baseItems, [], "Home page and maybe a blog.");
    expect(questions.some((q) => q.topic === "deadline")).toBe(true);

    const formatted = formatQuestions(questions, {
      "topic:deadline": formatSuggestionQuestion("2 weeks"),
    });
    expect(formatted).toContain("We suggest 2 weeks. Does that work?");
  });
});

