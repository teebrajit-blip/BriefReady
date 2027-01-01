"use client";

import { TOPICS, type Item, type Status } from "@/lib/schema";
import ItemCard from "./ItemCard";
import StatusBadge, { STATUS_COPY } from "./StatusBadge";

type Props = {
  items: Item[];
  activeId: string | null;
  onActivate: (id: string) => void;
  onSaveText: (id: string, text: string) => void;
};

const GROUPS: Status[] = ["confirmed", "unclear", "missing"];

const EMPTY_COPY: Record<Status, string> = {
  confirmed: "No Confirmed details found. The request doesn't contain any sufficiently clear requirements.",
  unclear: "No Unclear points found. Everything mentioned is either Confirmed or Missing.",
  missing: "Nothing important is Missing. All checklist topics have been addressed.",
};

const TOPIC_INDEX = new Map(TOPICS.map((topic, index) => [topic, index]));

export default function ItemList({ items, activeId, onActivate, onSaveText }: Props) {
  return (
    <div className="item-groups">
      {GROUPS.map((status) => {
        const inGroup = items
          .filter((i) => i.status === status)
          // Stable sort by checklist topic order; original order within a topic.
          .map((item, index) => ({ item, index }))
          .sort(
            (a, b) =>
              (TOPIC_INDEX.get(a.item.topic) ?? 0) - (TOPIC_INDEX.get(b.item.topic) ?? 0) ||
              a.index - b.index,
          )
          .map((x) => x.item);

        return (
          <section
            key={status}
            className={`item-group group-${status}`}
            aria-labelledby={`group-${status}`}
          >
            <header className="item-group-head">
              <h3 id={`group-${status}`} className="item-group-title">
                <StatusBadge status={status} size="md" />
                <span className="item-group-count">{inGroup.length}</span>
              </h3>
              <p className="item-group-desc">{STATUS_COPY[status].description}</p>
            </header>

            {inGroup.length > 0 ? (
              <ul className="item-list">
                {inGroup.map((item) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    active={activeId === item.id}
                    onActivate={onActivate}
                    onSaveText={onSaveText}
                  />
                ))}
              </ul>
            ) : (
              <p className="item-group-empty">{EMPTY_COPY[status]}</p>
            )}
          </section>
        );
      })}
    </div>
  );
}

