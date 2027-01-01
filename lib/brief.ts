import {
  TOPICS,
  TOPIC_LABELS,
  type Item,
  type SuggestedProposal,
  type Topic,
} from "./schema";

/**
 * The brief and checklist are written by our own code from a fixed template.
 * No second AI pass is involved, so nothing can be added that is not already
 * a point in front of the user.
 */

export const BRIEF_HEADINGS: Record<Topic, string> = {
  pages: "PAGES",
  features: "FEATURES",
  content: "CONTENT",
  design: "DESIGN",
  deadline: "DEADLINE",
  budget: "BUDGET",
  responsibilities: "RESPONSIBILITIES",
  acceptance: "ACCEPTANCE",
  other: "OTHER",
};

export const BRIEF_INTRO =
  "Built only from Confirmed points. Anything still unclear is marked “To be confirmed”.";

/**
 * One heading per topic. Confirmed points are listed as facts; Unclear points
 * and topics with nothing Confirmed get "To be confirmed". A request with no
 * date can therefore never produce a date here.
 */
export function buildBrief(
  items: Item[],
  suggestedProposals: SuggestedProposal[] = [],
): string {
  const lines: string[] = ["PROJECT BRIEF", BRIEF_INTRO];

  for (const topic of TOPICS) {
    lines.push("", BRIEF_HEADINGS[topic]);

    const inTopic = items.filter((i) => i.topic === topic);
    const confirmed = inTopic.filter((i) => i.status === "confirmed");
    const unclear = inTopic.filter((i) => i.status === "unclear");
    const pendingProposals = suggestedProposals.filter((p) => p.topic === topic);

    if (confirmed.length === 0 && unclear.length === 0) {
      if (pendingProposals.length === 0) {
        lines.push("- To be confirmed");
      } else {
        for (const p of pendingProposals) {
          lines.push(`- To be confirmed (Proposed, awaiting client: ${p.text})`);
        }
      }
      continue;
    }

    for (const item of confirmed) {
      const edited = item.source === "user-edit" ? " (Edited by you)" : "";
      lines.push(`- ${item.text}${edited}`);
    }
    for (const item of unclear) {
      const edited = item.source === "user-edit" ? " (Edited by you)" : "";
      lines.push(`- To be confirmed: ${item.text}${edited}`);
    }
    for (const p of pendingProposals) {
      lines.push(`- To be confirmed (Proposed, awaiting client: ${p.text})`);
    }
  }

  return lines.join("\n");
}

export type ChecklistEntry = { id: string; text: string };

/**
 * One tick box for each Confirmed deliverable or feature, plus every topic
 * confirmed by an accepted client answer. The reply marker is kept separately
 * so editing a reply point's wording does not remove it from the checklist.
 */
export function buildChecklist(items: Item[]): ChecklistEntry[] {
  return items
    .filter((i) => {
      if (i.status !== "confirmed") return false;
      const isDeliverableOrFeature = i.category === "deliverable" || i.category === "feature";
      const confirmedByReply = i.source === "client-reply" || i.fromReply === true;
      return isDeliverableOrFeature || confirmedByReply;
    })
    .map((i) => ({ id: i.id, text: i.text }));
}

export function formatChecklist(
  entries: ChecklistEntry[],
  checked: Record<string, boolean | undefined> = {},
): string {
  return entries
    .map((e) => `- [${checked[e.id] ? "x" : " "}] ${e.text}`)
    .join("\n");
}

/** Used by the UI to label topic chips and section headings. */
export function topicLabel(topic: Topic): string {
  return TOPIC_LABELS[topic];
}

