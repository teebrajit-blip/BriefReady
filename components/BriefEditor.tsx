"use client";

import { useId } from "react";
import { IconPencil } from "./icons";

type Props = {
  briefText: string;
  edited: boolean;
  outOfDate: boolean;
  onChange: (value: string) => void;
  onRebuild: () => void;
};

/**
 * The brief is generated from points. If the user edits it directly we keep
 * their version and warn before rebuilding over it.
 */
export default function BriefEditor({ briefText, edited, outOfDate, onChange, onRebuild }: Props) {
  const id = useId();

  return (
    <div className="brief-editor">
      {edited ? (
        <div className="notice notice-edit" role="status">
          <p>
            <strong>Edited by you.</strong>{" "}
            {outOfDate
              ? "You have made changes to the brief. Rebuilding will replace your edits with the updated points."
              : "You've edited this brief manually. Your changes will remain unchanged until you rebuild from the points."}
          </p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onRebuild}>
            Rebuild from points
          </button>
        </div>
      ) : null}

      <label htmlFor={id} className="field-label">
        {edited ? (
          <>
            <IconPencil size={14} />
            Your edited brief
          </>
        ) : (
          <>Brief text — edit any line</>
        )}
      </label>
      <textarea
        id={id}
        className="brief-area"
        value={briefText}
        onChange={(e) => onChange(e.target.value)}
        rows={24}
        spellCheck="false"
        aria-describedby={`${id}-help`}
      />
      <p id={`${id}-help`} className="panel-foot">
        {edited
          ? "Your edited version will be copied. Rebuild from the points to restore the original template."
          : "Once you type here, the brief is marked 'Edited by you'. Your text won't be overwritten automatically."}
      </p>
    </div>
  );
}

