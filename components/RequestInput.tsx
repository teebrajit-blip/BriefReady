"use client";

import Link from "next/link";
import { DEMO_SAMPLES, SAMPLES, type Sample } from "@/lib/samples";
import { MAX_REQUEST_CHARS } from "@/lib/schema";
import { IconArrowRight, IconLock, IconSparkles } from "./icons";

const CHIP_LABELS: Record<string, string> = {
  "vague-bakery": "Vague bakery",
  "hinglish-fest-app": "Hinglish fest app",
  "contradictory-portfolio": "Conflicting brief",
  "hostile-yoga-studio": "Hostile line",
};

const PLACEHOLDER =
  "e.g. Hi, I need a website for my bakery. We'd like a menu page and a contact page, something warm and simple. I can share photos. We open in March and our budget is around ₹15,000.";

type Props = {
  value: string;
  onChange: (value: string) => void;
  onAnalyse: () => void;
  loading: boolean;
  error: string | null;
  selectedSample: Sample | null;
  onPickSample: (sample: Sample) => void;
  /** null while checking the server, true when live AI is configured, false when only samples work. */
  liveAvailable: boolean | null;
};

export default function RequestInput({
  value,
  onChange,
  onAnalyse,
  loading,
  error,
  selectedSample,
  onPickSample,
  liveAvailable,
}: Props) {
  const length = value.length;
  const over = length > MAX_REQUEST_CHARS;
  const near = !over && length > MAX_REQUEST_CHARS * 0.9;
  const counterClass = over ? "is-over" : near ? "is-near" : "";

  return (
    <section className="panel request-panel" aria-labelledby="request-title">
      <div className="panel-head">
        <div>
          <h2 id="request-title" className="panel-title">
            The client&apos;s request
          </h2>
          <p className="panel-sub">Paste the client&apos;s original message as received. Messy notes and incomplete requests are fine.</p>
        </div>
        <span className="chip chip-soft">
          <IconLock size={13} />
          Stays in this browser
        </span>
      </div>

      <label htmlFor="request-input" className="sr-only">
        Paste the client&apos;s project request
      </label>
      <textarea
        id="request-input"
        className="request-area"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !loading) {
            e.preventDefault();
            onAnalyse();
          }
        }}
        placeholder={PLACEHOLDER}
        rows={9}
        spellCheck="true"
        aria-describedby="request-counter request-privacy"
        aria-invalid={over || undefined}
      />

      <div className="request-meta">
        <span id="request-counter" className={`counter ${counterClass}`.trim()} aria-live="polite">
          {length.toLocaleString("en-US")} / {MAX_REQUEST_CHARS.toLocaleString("en-US")} characters
          {over ? (
            <strong> — over by {(length - MAX_REQUEST_CHARS).toLocaleString("en-US")}</strong>
          ) : null}
        </span>
        <span className="meta-hint">1 to 5,000 characters · Ctrl + Enter to analyse</span>
      </div>

      {error ? (
        <div className="notice notice-error" role="alert">
          <p>{error}</p>
          <p className="notice-hint">
            {liveAvailable === false
              ? "Live AI is not configured on this server. Load a sample request below to use the full flow without a key."
              : "You can also load a sample request below to try the full flow without calling live AI."}
          </p>
        </div>
      ) : null}

      {selectedSample ? (
        <div className="notice notice-demo" role="status">
          <p>
            <strong>Sample loaded.</strong> &ldquo;{selectedSample.title}&rdquo; uses canned AI output
            checked by the same verification code — no API key needed. Edit the text to switch to live
            AI.
          </p>
        </div>
      ) : null}

      <div className="request-actions">
        <button
          type="button"
          className="btn btn-primary btn-lg"
          onClick={onAnalyse}
          disabled={loading}
          aria-busy={loading}
        >
          {loading ? (
            <>
              <span className="spinner" aria-hidden="true" />
              {selectedSample ? "Analysing sample…" : "Analysing…"}
            </>
          ) : (
            <>
              {selectedSample ? "Analyse sample" : "Analyse request"}
              <IconArrowRight size={18} />
            </>
          )}
        </button>
        <span className="request-hint">
          {selectedSample
            ? "Runs the sample's canned output through the real checks."
            : "Live AI reads the request, then our code verifies every point."}
        </span>
      </div>

      <p id="request-privacy" className="privacy-line">
        <IconLock size={14} />
        <span>
          Live analysis sends your text to Google Gemini. Remove names, phone numbers and other personal
          details first. Request text is never logged.
        </span>
      </p>

      <div className="sample-picker">
        <p className="sample-picker-title">
          <IconSparkles size={14} />
          Curious how it works? Explore the features with a sample request.
        </p>
        <div className="chip-row">
          {DEMO_SAMPLES.map((s) => {
            const active = selectedSample?.id === s.id;
            return (
              <button
                key={s.id}
                type="button"
                className={`sample-chip${active ? " is-selected" : ""}`}
                aria-pressed={active}
                onClick={() => onPickSample(s)}
              >
                {CHIP_LABELS[s.id] ?? s.title}
              </button>
            );
          })}
        </div>
        <Link href="/samples" className="text-link">
          Browse all {SAMPLES.length} test requests
          <IconArrowRight size={14} />
        </Link>
      </div>
    </section>
  );
}

