"use client";

import { useEffect, useRef, useState } from "react";
import {
  CATEGORY_LABELS,
  TOPIC_LABELS,
  type Item,
} from "@/lib/schema";
import { IconPencil, IconQuote } from "./icons";
import StatusBadge from "./StatusBadge";

type Props = {
  item: Item;
  active: boolean;
  onActivate: (id: string) => void;
  onSaveText: (id: string, text: string) => void;
};

export default function ItemCard({ item, active, onActivate, onSaveText }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.text);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const editable = item.status !== "missing";
  const quoteInRequest = Boolean(item.quote) && item.source !== "client-reply";

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  function startEdit() {
    setDraft(item.text);
    setEditing(true);
  }

  function cancel() {
    setEditing(false);
    setDraft(item.text);
  }

  function save() {
    const text = draft.replace(/\s+/g, " ").trim();
    if (!text) return;
    if (text !== item.text) onSaveText(item.id, text);
    setEditing(false);
  }

  return (
    <li
      className={`item-card item-${item.status}${active ? " is-active" : ""}`}
      data-item-id={item.id}
    >
      <div className="item-top">
        <StatusBadge status={item.status} size="sm" />
        <span className="chip chip-topic">{TOPIC_LABELS[item.topic]}</span>
        {item.category ? (
          <span className="chip chip-cat">{CATEGORY_LABELS[item.category]}</span>
        ) : null}
        {item.source === "client-reply" ? (
          <span className="chip chip-reply">From client reply</span>
        ) : null}
        {item.source === "user-edit" ? (
          <span className="chip chip-edited">
            <IconPencil size={12} />
            Edited by you
          </span>
        ) : null}
      </div>

      {editing ? (
        <form
          className="item-edit-form"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <label htmlFor={`edit-${item.id}`} className="sr-only">
            Edit point text
          </label>
          <textarea
            id={`edit-${item.id}`}
            ref={inputRef}
            className="item-edit-area"
            value={draft}
            rows={2}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") cancel();
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                save();
              }
            }}
          />
          <div className="item-edit-actions">
            <button type="submit" className="btn btn-primary btn-xs" disabled={!draft.trim()}>
              Save
            </button>
            <button type="button" className="btn btn-ghost btn-xs" onClick={cancel}>
              Cancel
            </button>
            <span className="item-edit-hint">Source becomes “Edited by you”. The quote stays.</span>
          </div>
        </form>
      ) : (
        <p className="item-text">{item.text}</p>
      )}

      {item.quote ? (
        <blockquote className="item-quote">
          <IconQuote size={14} />
          <p>
            &ldquo;{item.quote}&rdquo;
          </p>
        </blockquote>
      ) : item.status === "missing" ? (
        <p className="item-noquote">
          No quote — the request never mentions this. Add it to your questions or ask the client.
        </p>
      ) : null}

      <div className="item-actions">
        {quoteInRequest && !editing ? (
          <button
            type="button"
            className={`btn btn-ghost btn-xs${active ? " is-pressed" : ""}`}
            aria-pressed={active}
            onClick={() => onActivate(item.id)}
          >
            <IconQuote size={13} />
            {active ? "Showing in request" : "Show quote in request"}
          </button>
        ) : null}
        {editable && !editing ? (
          <button type="button" className="btn btn-ghost btn-xs" onClick={startEdit}>
            <IconPencil size={13} />
            Edit text
          </button>
        ) : null}
        {!editable && !quoteInRequest ? (
          <span className="item-actions-note">This is a gap to raise, not a client statement.</span>
        ) : null}
      </div>
    </li>
  );
}

