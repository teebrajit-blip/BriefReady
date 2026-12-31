"use client";

import { useEffect, useMemo, useRef } from "react";
import { buildSegments, computeCoverage } from "@/lib/coverage";
import { TOPIC_LABELS, type Item } from "@/lib/schema";
import { IconSparkles } from "./icons";

type Props = {
  text: string;
  items: Item[];
  activeId: string | null;
  coverageOn: boolean;
  onSelect: (id: string) => void;
};

/**
 * Shows the original request untouched, with each verified quote highlighted.
 * Clicking a highlight (or a point's "Show quote in request") scrolls to the quote.
 * Rendered inside the Request stage; the stage header owns the Coverage toggle.
 */
export default function SourceView({ text, items, activeId, coverageOn, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  const segments = useMemo(() => buildSegments(text, items, activeId), [text, items, activeId]);
  const coverage = useMemo(() => computeCoverage(text, items), [text, items]);

  useEffect(() => {
    if (!activeId) return;
    const root = containerRef.current;
    if (!root) return;
    const el = root.querySelector<HTMLElement>('[data-seg-active="true"]');
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [activeId, segments]);

  const activeItem = activeId ? items.find((i) => i.id === activeId) : null;
  let activeNote: string | null = null;
  if (activeItem) {
    if (activeItem.status === "missing") {
      activeNote = `“${TOPIC_LABELS[activeItem.topic]}” has no quote: the request never mentions it.`;
    } else if (activeItem.source === "client-reply") {
      activeNote = "The selected point comes from a client answer, not this request.";
    }
  }

  const uncoveredSentences = coverage.sentences.filter((s) => !s.touched);
  const hasQuotes = segments.some((s) => s.itemIds.length > 0);

  return (
    <div className="source-view">
      {coverageOn ? (
        <div className="coverage-panel" role="status">
          <div className="coverage-num">
            <strong>
              <span className="sr-only">Coverage: </span>
              {coverage.touched} of {coverage.total}
            </strong>{" "}
            sentence{coverage.total === 1 ? "" : "s"} quoted
          </div>
          <div
            className="coverage-bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={coverage.percent}
            aria-label="Share of sentences quoted by a verified point"
          >
            <span style={{ width: `${coverage.percent}%` }} />
          </div>
          <p className="coverage-legend">
            <span className="legend-swatch swatch-quoted" aria-hidden="true" /> quoted by a point
            <span className="legend-swatch swatch-uncovered" aria-hidden="true" /> not quoted by any point
          </p>
          {uncoveredSentences.length === 0 && coverage.total > 0 ? (
            <p className="coverage-ok">
              <IconSparkles size={13} /> Every sentence is quoted by at least one point.
            </p>
          ) : null}
          {uncoveredSentences.length > 0 ? (
            <p className="coverage-warn">
              {uncoveredSentences.length} sentence{uncoveredSentences.length === 1 ? "" : "s"} no quote
              touches — read {uncoveredSentences.length === 1 ? "it" : "them"} yourself in case the AI
              missed something.
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="source-text" ref={containerRef} tabIndex={hasQuotes ? 0 : undefined}>
        {segments.map((seg, index) => {
          if (seg.itemIds.length > 0) {
            return (
              <mark
                key={index}
                className={`quote-mark${seg.active ? " is-active" : ""}${
                  seg.uncovered && coverageOn ? " is-uncovered" : ""
                }`}
                data-seg-active={seg.active ? "true" : undefined}
                data-item-id={seg.primaryId ?? undefined}
                role="button"
                tabIndex={0}
                title="Show the point built from this quote"
                onClick={() => seg.primaryId && onSelect(seg.primaryId)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (seg.primaryId) onSelect(seg.primaryId);
                  }
                }}
              >
                {seg.text}
              </mark>
            );
          }
          if (coverageOn && seg.uncovered) {
            return (
              <span key={index} className="uncovered-text">
                {seg.text}
              </span>
            );
          }
          return <span key={index}>{seg.text}</span>;
        })}
      </div>

      {activeNote ? (
        <p className="source-note" role="status">
          {activeNote}
        </p>
      ) : null}

      <p className="source-foot">
        {hasQuotes ? (
          <>Highlighted words are quotes checked against this text. Select one to highlight its point; open Points to edit or review it.</>
        ) : (
          <>No verified quotes in this request yet.</>
        )}
      </p>
    </div>
  );
}

