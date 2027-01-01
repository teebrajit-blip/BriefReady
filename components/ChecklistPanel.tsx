"use client";

import type { ChecklistEntry } from "@/lib/brief";
import { IconClipboard, IconCheck } from "./icons";

type Props = {
  entries: ChecklistEntry[];
  checked: Record<string, boolean>;
  onCheck: (id: string, on: boolean) => void;
};

export default function ChecklistPanel({ entries, checked, onCheck }: Props) {
  if (entries.length === 0) {
    return (
      <div className="empty-state">
        <span className="empty-icon" aria-hidden="true">
          <IconClipboard size={22} />
        </span>
        <h3>No Confirmed checklist items yet</h3>
        <p>
          This checklist contains confirmed deliverables, features, and details from accepted
          client responses. Resolve Unclear points or accept client replies to add more items.
        </p>
      </div>
    );
  }

  const done = entries.filter((e) => checked[e.id]).length;

  return (
    <div className="checklist-panel">
      <p className="panel-intro">
        Every confirmed requirement appears as a seperate checklist item, including details validated
        through client responses. Unresolved items are excluded until confirmed.
      </p>
      <ul className="checklist">
        {entries.map((entry) => (
          <li key={entry.id}>
            <label className="check-row">
              <input
                type="checkbox"
                checked={Boolean(checked[entry.id])}
                onChange={(e) => onCheck(entry.id, e.target.checked)}
              />
              <span className="check-box" aria-hidden="true">
                <IconCheck size={14} />
              </span>
              <span className="check-text">{entry.text}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="panel-foot">
        {done} of {entries.length} ticked. Ticks stay on this device and are copied as{" "}
        <code>[x]</code> or <code>[ ]</code>.
      </p>
    </div>
  );
}

