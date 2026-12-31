"use client";

import { useEffect, useRef, useState } from "react";
import { IconCheck, IconCopy, IconX } from "./icons";

type Props = {
  text: string;
  label: string;
  disabled?: boolean;
  /** Icon-only button with screen-reader text when true. */
  compact?: boolean;
  className?: string;
};

/**
 * Copies text with navigator.clipboard.writeText, falling back to a hidden
 * textarea when the Clipboard API is unavailable. Shows "Copied" briefly.
 */
export default function CopyButton({ text, label, disabled = false, compact = false, className = "" }: Props) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  async function copy() {
    if (disabled) return;
    let ok = false;

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.top = "0";
        area.style.left = "0";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.focus();
        area.select();
        ok = document.execCommand("copy");
        document.body.removeChild(area);
      } catch {
        ok = false;
      }
    }

    setState(ok ? "copied" : "failed");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 1800);
  }

  const visible = state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : label;
  const Icon = state === "copied" ? IconCheck : state === "failed" ? IconX : IconCopy;

  return (
    <button
      type="button"
      className={`btn btn-secondary btn-sm copy-btn ${compact ? "copy-btn-compact" : ""} ${className}`.trim()}
      onClick={() => void copy()}
      disabled={disabled}
      data-state={state}
      aria-label={compact ? label : undefined}
      title={compact ? label : undefined}
    >
      <Icon size={15} />
      <span className={compact ? "sr-only" : undefined} aria-live="polite">
        {visible}
      </span>
    </button>
  );
}

