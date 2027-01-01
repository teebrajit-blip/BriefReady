import { describe, expect, test } from "vitest";
import { verifyAll } from "@/lib/analyse";
import { buildBrief, buildChecklist } from "@/lib/brief";
import { applyProposal, proposeReplyChanges, pruneResolvedConflicts } from "@/lib/reply";
import { buildQuestions } from "@/lib/questions";
import type { Item } from "@/lib/schema";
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

const replyItem = (over: Partial<Item> = {}) => item({ source: "client-reply", ...over });

describe("proposeReplyChanges", () => {
  test("a reply that fills a missing topic replaces the placeholder", () => {
    const current = [
      item({ id: "m1", topic: "deadline", text: "No information about deadline", status: "missing", quote: null, category: null }),
    ];
    const incoming = [replyItem({ id: "r1", topic: "deadline", text: "Launch by 20 January", category: "date", quote: "by 20 January" })];
    const proposals = proposeReplyChanges(current, incoming);
    expect(proposals).toHaveLength(1);
    expect(proposals[0]).toMatchObject({ topic: "deadline", kind: "fills-missing", replaces: ["m1"] });
    expect(proposals[0].incoming[0]).toMatchObject({ text: "Launch by 20 January", source: "client-reply" });
    expect(proposals[0].incoming[0].id).not.toBe("r1");
  });

  test("a reply that clears up an unclear topic replaces only the unclear points", () => {
    const current = [
      item({ id: "c1", topic: "budget", text: "Budget of ₹10,000", status: "confirmed", category: "constraint" }),
      item({ id: "u1", topic: "budget", text: "Maybe up to ₹30,000", status: "unclear", category: "constraint" }),
      item({ id: "u2", topic: "budget", text: "Around ₹15,000", status: "unclear", category: "constraint" }),
      item({ id: "p1", topic: "pages", text: "Home page", status: "confirmed", category: "deliverable" }),
    ];
    const incoming = [replyItem({ topic: "budget", text: "Budget is ₹20,000", category: "constraint", quote: "₹20,000" })];
    const proposals = proposeReplyChanges(current, incoming);
    expect(proposals).toHaveLength(1);
    expect(proposals[0].kind).toBe("resolves-unclear");
    expect(proposals[0].replaces.sort()).toEqual(["u1", "u2"]);

    const next = applyProposal(current, proposals[0]);
    expect(next.map((i) => i.id)).toEqual(["c1", "p1", proposals[0].incoming[0].id]);
    expect(next.find((i) => i.text === "Budget is ₹20,000")?.source).toBe("client-reply");
  });

  test("accepting a change fills missing and unclear points together for that topic", () => {
    const current = [
      item({ id: "u1", topic: "features", text: "Maybe a blog", status: "unclear" }),
      item({ id: "f1", topic: "features", text: "Contact form", status: "confirmed" }),
    ];
    const incoming = [
      replyItem({ topic: "features", text: "Blog with comments", quote: "a blog" }),
      replyItem({ topic: "features", text: "Newsletter signup", quote: "newsletter" }),
    ];
    const [proposal] = proposeReplyChanges(current, incoming);
    expect(proposal.kind).toBe("resolves-unclear");
    expect(proposal.replaces).toEqual(["u1"]);
    const next = applyProposal(current, proposal);
    expect(next.filter((i) => i.topic === "features").map((i) => i.text)).toEqual([
      "Contact form",
      "Blog with comments",
      "Newsletter signup",
    ]);
  });

  test("a reply for an already-confirmed topic is proposed as an addition", () => {
    const current = [item({ id: "p1", topic: "pages", text: "Home page", status: "confirmed", category: "deliverable" })];
    const incoming = [replyItem({ topic: "pages", text: "Add a pricing page", category: "deliverable", quote: "a pricing page" })];
    const [proposal] = proposeReplyChanges(current, incoming);
    expect(proposal.kind).toBe("addition");
    expect(proposal.replaces).toEqual([]);
    const next = applyProposal(current, proposal);
    expect(next).toHaveLength(2);
    expect(next[1].source).toBe("client-reply");
  });

  test("duplicate points are not proposed", () => {
    const current = [item({ id: "p1", topic: "pages", text: "Home page", quote: "a home page", status: "confirmed", category: "deliverable" })];
    const sameText = [replyItem({ topic: "pages", text: "home page", quote: "a home page" })];
    const sameQuote = [replyItem({ topic: "pages", text: "The home page", quote: "A HOME PAGE" })];
    expect(proposeReplyChanges(current, sameText)).toHaveLength(0);
    expect(proposeReplyChanges(current, sameQuote)).toHaveLength(0);
  });

  test("groups incoming points by topic, in topic order", () => {
    const current = [
      item({ id: "m1", topic: "deadline", status: "missing", text: "No information about deadline", quote: null, category: null }),
      item({ id: "m2", topic: "budget", status: "missing", text: "No information about budget", quote: null, category: null }),
    ];
    const incoming = [
      replyItem({ topic: "budget", text: "Budget ₹15,000", category: "constraint" }),
      replyItem({ topic: "deadline", text: "By 20 January", category: "date" }),
      replyItem({ topic: "deadline", text: "Launch on a weekday", category: "date" }),
    ];
    const proposals = proposeReplyChanges(current, incoming);
    expect(proposals.map((p) => p.topic)).toEqual(["deadline", "budget"]);
    expect(proposals[0].incoming).toHaveLength(2);
  });

  test("rejecting leaves the current points untouched", () => {
    const current = [
      item({ id: "m1", topic: "deadline", status: "missing", text: "No information about deadline", quote: null, category: null }),
    ];
    const proposals = proposeReplyChanges(current, [replyItem({ topic: "deadline", text: "By 20 January", category: "date" })]);
    // Rejecting means simply not calling applyProposal.
    expect(current).toHaveLength(1);
    expect(current[0].status).toBe("missing");
    expect(proposals).toHaveLength(1);
  });
});

describe("demo reply flows", () => {
  test("vague bakery: the sample reply creates a proposal for every open topic and fills the brief", () => {
    const sample = SAMPLE_SET_A.find((s) => s.id === "vague-bakery")!;
    const first = verifyAll(sample.ai, sample.request);
    const reply = verifyAll(sample.reply!.ai, sample.reply!.request);
    const proposals = proposeReplyChanges(first.items, reply.items);
    expect(proposals.map((p) => p.topic).sort()).toEqual(
      ["acceptance", "budget", "deadline", "design", "features", "pages", "responsibilities"].sort(),
    );

    let items = first.items;
    for (const p of proposals) items = applyProposal(items, p);

    // Every point is now resolved for the brief.
    expect(items.some((i) => i.status === "missing")).toBe(false);
    expect(items.some((i) => i.status === "unclear")).toBe(false);
    const brief = buildBrief(items);
    expect(brief).toContain("- Home, Menu and Contact pages");
    expect(brief).toContain("- Budget of ₹15,000");
    expect(brief).toContain("- No online ordering");
    // Every important topic is resolved. Only the optional OTHER heading stays open.
    expect(brief).not.toContain("To be confirmed:");
    expect(brief.match(/^- To be confirmed$/gm) ?? []).toHaveLength(1);
    expect(buildQuestions(items, [])).toHaveLength(0);
    expect(buildChecklist(items).length).toBeGreaterThan(0);
  });

  test("accepted replies add newly confirmed topics to the checklist", () => {
    const sample = SAMPLE_SET_A.find((s) => s.id === "vague-bakery")!;
    const first = verifyAll(sample.ai, sample.request);
    const reply = verifyAll(sample.reply!.ai, sample.reply!.request);
    const proposals = proposeReplyChanges(first.items, reply.items);

    let items = first.items;
    expect(buildChecklist(items)).toEqual([]);
    for (const p of proposals) items = applyProposal(items, p);

    const checklist = buildChecklist(items).map((c) => c.text);
    expect(checklist).toContain("Home, Menu and Contact pages");
    expect(checklist).toContain("Launch by 20 January");
    expect(checklist).toContain("Budget of ₹15,000");
    expect(checklist).toContain("Warm, cosy style with soft colours");
    expect(checklist).toContain("Client handles the domain; freelancer handles design and hosting");
    expect(checklist).toContain("Approval after one round of changes");
    // An initially Confirmed responsibility is still not a delivery checklist item.
    expect(checklist).not.toContain("The client's cousin can share some photos");
  });

  test("contradictory portfolio: the sample reply resolves both conflicts and the open topics", () => {
    const sample = SAMPLE_SET_A.find((s) => s.id === "contradictory-portfolio")!;
    const first = verifyAll(sample.ai, sample.request);
    expect(first.conflicts).toHaveLength(2);
    expect(
      [...new Set(first.items.filter((i) => i.status === "unclear").map((i) => i.topic))].sort(),
    ).toEqual(["budget", "deadline", "design", "features"]);

    const reply = verifyAll(sample.reply!.ai, sample.reply!.request);
    const proposals = proposeReplyChanges(first.items, reply.items);
    let items = first.items;
    let conflicts = first.conflicts;
    expect(conflicts).toHaveLength(2);
    for (const p of proposals) {
      const replaced = items.filter((i) => p.replaces.includes(i.id));
      items = applyProposal(items, p);
      conflicts = pruneResolvedConflicts(items, conflicts, replaced);
    }

    // Accepting the reply resolves both conflicts, so their questions disappear too.
    expect(conflicts).toHaveLength(0);
    expect(items.some((i) => i.status === "missing" || i.status === "unclear")).toBe(false);
    expect(buildQuestions(items, conflicts)).toHaveLength(0);
    const brief = buildBrief(items);
    expect(brief).toContain("- Launch in March");
    expect(brief).not.toContain("next Friday");
    expect(brief).toContain("- Budget of ₹30,000");
    expect(brief).not.toContain("10,000");
    expect(brief).toContain("- No blog needed");
    const checklist = buildChecklist(items).map((c) => c.text);
    expect(checklist).toContain("Homepage, gallery and contact page");
    expect(checklist).toContain("Launch in March");
    expect(checklist).toContain("Budget of ₹30,000");
    expect(checklist).toContain("No blog needed");
    expect(checklist).toContain("Black and white photos in a grid layout");
    expect(checklist).toContain("Approved when the site is live and the gallery loads properly");
  });

  test("a conflict survives while either side is still quoted by a point", () => {
    const current = [
      item({ id: "d1", topic: "deadline", status: "unclear", quote: "by next Friday" }),
      item({ id: "d2", topic: "deadline", status: "unclear", quote: "in March" }),
      item({ id: "p1", topic: "pages", status: "confirmed", quote: "a homepage" }),
    ];
    const conflicts = [{ id: "c1", quoteA: "by next Friday", quoteB: "in March" }];
    // Accepting an unrelated pages change keeps the deadline conflict.
    const [pagesChange] = proposeReplyChanges(current, [
      replyItem({ topic: "pages", text: "Add a contact page", category: "deliverable", quote: "a contact page" }),
    ]);
    const afterPages = applyProposal(current, pagesChange);
    const pagesReplaced = current.filter((i) => pagesChange.replaces.includes(i.id));
    expect(pagesReplaced).toHaveLength(0);
    expect(pruneResolvedConflicts(afterPages, conflicts, pagesReplaced).map((c) => c.id)).toEqual(["c1"]);
    // A conflict not carried by any replaced point is never dropped.
    expect(pruneResolvedConflicts(afterPages, conflicts, [])).toHaveLength(1);

    // Accepting a new deadline replaces both sides, so the conflict is resolved,
    // even though the new point reuses similar words ("Launch in ...").
    const [deadlineChange] = proposeReplyChanges(current, [
      replyItem({ topic: "deadline", text: "Launch in June", category: "date", quote: "in June" }),
    ]);
    const replaced = current.filter((i) => deadlineChange.replaces.includes(i.id));
    const afterDeadline = applyProposal(current, deadlineChange);
    expect(pruneResolvedConflicts(afterDeadline, conflicts, replaced)).toHaveLength(0);
  });
});

