import { norm, quotesTouch } from "./analyse";
import { newId } from "./id";
import { TOPICS, type Conflict, type Item, type ReplyProposal } from "./schema";

/**
 * Client reply loop.
 *
 * Given the points we already show and points verified from the client's new
 * reply, propose one change per topic. Nothing changes until the user accepts.
 */
export function proposeReplyChanges(
  current: Item[],
  replyItems: Item[],
): ReplyProposal[] {
  const proposals: ReplyProposal[] = [];

  for (const topic of TOPICS) {
    // "missing" placeholders are added by analyse() to every text it checks;
    // they are not things the client said, so they never become reply changes.
    const incomingForTopic = replyItems.filter(
      (i) => i.topic === topic && i.status !== "missing",
    );
    if (incomingForTopic.length === 0) continue;

    const existing = current.filter((i) => i.topic === topic);
    const missing = existing.filter((i) => i.status === "missing");
    const unclear = existing.filter((i) => i.status === "unclear");
    const confirmed = existing.filter((i) => i.status === "confirmed");

    let kind: ReplyProposal["kind"];
    let replaces: string[];
    let incoming = incomingForTopic;

    if (missing.length > 0) {
      // The topic was never answered; the reply fills it in.
      kind = "fills-missing";
      replaces = [...missing, ...unclear].map((i) => i.id);
    } else if (unclear.length > 0) {
      // The reply clears up a vague or conflicting point.
      kind = "resolves-unclear";
      replaces = unclear.map((i) => i.id);
    } else {
      // The topic was already confirmed. Only add something genuinely new.
      kind = "addition";
      replaces = [];
      incoming = incomingForTopic.filter(
        (i) =>
          !confirmed.some(
            (c) =>
              norm(c.text) === norm(i.text) ||
              (c.quote && i.quote && norm(c.quote) === norm(i.quote)),
          ),
      );
      if (incoming.length === 0) continue;
    }

    proposals.push({
      id: newId(),
      topic,
      kind,
      replaces,
      incoming: incoming.map((i) => ({
        ...i,
        id: newId(),
        source: "client-reply",
        fromReply: true,
      })),
    });
  }

  return proposals;
}

/** Apply an accepted proposal: remove what it replaces and add its new points. */
export function applyProposal(current: Item[], proposal: ReplyProposal): Item[] {
  const replaced = new Set(proposal.replaces);
  return [...current.filter((i) => !replaced.has(i.id)), ...proposal.incoming];
}

/**
 * After a change is accepted, drop any conflict whose conflicting points were
 * just replaced. A conflict this change did not touch stays open, even if a
 * new point happens to reuse similar words.
 *
 * `replaced` are the points that were removed by the accepted proposal.
 */
export function pruneResolvedConflicts(
  items: Item[],
  conflicts: Conflict[],
  replaced: Pick<Item, "quote">[] = [],
): Conflict[] {
  // Before the change, which points witnessed each side?
  // (Callers pass the items that were removed, so anything still touching a
  // side must have been replaced too.)
  const touches = (quote: string | null, needle: string) =>
    Boolean(quote) && quotesTouch(quote as string, needle);

  return conflicts.filter((c) => {
    const replacedA = replaced.some((r) => touches(r.quote, c.quoteA));
    const replacedB = replaced.some((r) => touches(r.quote, c.quoteB));
    if (!replacedA && !replacedB) return true;

    const stillOpenA = !replacedA && items.some((i) => touches(i.quote, c.quoteA));
    const stillOpenB = !replacedB && items.some((i) => touches(i.quote, c.quoteB));
    return stillOpenA || stillOpenB;
  });
}

