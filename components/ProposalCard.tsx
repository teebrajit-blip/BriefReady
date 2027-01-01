"use client";

import { TOPIC_LABELS, type Item, type ReplyProposal } from "@/lib/schema";
import { IconArrowRight, IconQuote } from "./icons";
import StatusBadge from "./StatusBadge";

const KIND_LABELS: Record<ReplyProposal["kind"], string> = {
  "fills-missing": "Fills a Missing topic",
  "resolves-unclear": "Clears up an Unclear topic",
  addition: "Adds to a Confirmed topic",
};

const KIND_HINTS: Record<ReplyProposal["kind"], string> = {
  "fills-missing": "The original request never mentioned this topic. Accepting adds the new points.",
  "resolves-unclear": "Accepting replaces the vague or conflicting points with what the reply says.",
  addition: "Nothing is removed. Accepting adds these as extra points.",
};

type Props = {
  proposal: ReplyProposal;
  oldItems: Item[];
  onAccept: () => void;
  onReject: () => void;
};

export default function ProposalCard({ proposal, oldItems, onAccept, onReject }: Props) {
  const topic = TOPIC_LABELS[proposal.topic];
  const replaced = oldItems.filter((i) => proposal.replaces.includes(i.id));
  const isAddition = proposal.kind === "addition";

  return (
    <article className={`proposal proposal-${proposal.kind}`} aria-label={`Proposed change for ${topic}`}>
      <header className="proposal-head">
        <span className="chip chip-topic">{topic}</span>
        <span className={`chip proposal-kind kind-${proposal.kind}`}>
          {KIND_LABELS[proposal.kind]}
        </span>
      </header>
      <p className="proposal-hint">{KIND_HINTS[proposal.kind]}</p>

      <div className="proposal-compare">
        <div className="proposal-side proposal-old">
          <p className="proposal-side-label">Before — in your brief now</p>
          {replaced.length > 0 ? (
            <ul className="proposal-items">
              {replaced.map((item) => (
                <li key={item.id} className="proposal-item proposal-item-old">
                  <div className="proposal-item-top">
                    <StatusBadge status={item.status} size="sm" />
                  </div>
                  <p className="proposal-item-text">{item.text}</p>
                  {item.quote ? (
                    <p className="proposal-item-quote">
                      <IconQuote size={13} />
                      <span>&ldquo;{item.quote}&rdquo;</span>
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="proposal-none">
              {isAddition
                ? "Nothing is removed. The Confirmed points stay as they are."
                : "Nothing to replace."}
            </p>
          )}
        </div>

        <div className="proposal-arrow" aria-hidden="true">
          <IconArrowRight size={18} />
        </div>

        <div className="proposal-side proposal-new">
          <p className="proposal-side-label">After — from the client&apos;s reply</p>
          <ul className="proposal-items">
            {proposal.incoming.map((item) => (
              <li key={item.id} className="proposal-item proposal-item-new">
                <div className="proposal-item-top">
                  <StatusBadge status={item.status} size="sm" />
                  <span className="chip chip-reply">From client reply</span>
                </div>
                <p className="proposal-item-text">{item.text}</p>
                {item.quote ? (
                  <p className="proposal-item-quote">
                    <IconQuote size={13} />
                    <span>&ldquo;{item.quote}&rdquo;</span>
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <footer className="proposal-actions">
        <button type="button" className="btn btn-primary btn-sm" onClick={onAccept}>
          Accept change
          <span className="sr-only"> for {topic}</span>
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onReject}>
          Reject
          <span className="sr-only"> the change for {topic}</span>
        </button>
        <span className="proposal-wait">Nothing is updated without your approval.</span>
      </footer>
    </article>
  );
}

