# 06 · Limitations and roadmap

## Limitations

We list these plainly because BriefReady’s whole value is honesty about what is known.

### What the labels mean — and do not mean

- **Confirmed** means: the point has a quote that exists in the request, and the code found no vague, tentative, negated or conflicting wording around it. It does **not** mean a human has verified the point is important, correctly worded or complete. The UI shows every quote so the user can judge.
- **Unclear** means: the model marked it unclear, or a regex list found hedging/vagueness, or the quote negates the claimed text, or the quote sits on one side of a verified conflict. The wording lists (`TENTATIVE`, `VAGUE`, `NEGATION` in `lib/analyse.ts`) are heuristics: unusual phrasings can be misclassified in both directions. They cover English and common Hinglish words; other languages depend on the model’s own labels plus the quote check.
- **Missing** is reliable for the fixed checklist and nothing more. A topic can be “covered” by a weak Unclear point and so not be Missing. Anything outside the fixed topics is never reported as Missing (which is why `other` is optional and never auto-added).

### The AI’s role and its failure modes

- **Quote faithfulness is assumed, then checked.** A real model sometimes paraphrases instead of quoting; the code then drops the point. That is safe (no invented fact gets through as Confirmed), but it can lose a real requirement silently. There is no second pass that asks the model to re-quote a dropped point.
- **Contradiction detection is model-dependent.** Code verifies that both conflicting quotes exist and downgrades the affected points, but deciding that two statements actually contradict each other is the model’s judgement. Two different facts can be wrongly flagged as a conflict, or a real contradiction can be missed.
- **Vagueness is partly subjective.** “Clean” or “modern” are downgraded as vague by list; one could argue a clear enough design direction exists in some contexts. The user can edit the text, but editing does not re-run the status check.
- **Prompt injection is mitigated, not eliminated.** The prompt says the request is data, and code checks do not trust the model’s labels, but a hostile request could still influence which points the model proposes. It cannot, however, make a fact Confirmed without a real quote that passes the wording checks. The hostile sample shows one attempt; this is not a formal security proof.
- **No live-model benchmark yet.** The 20 samples use canned raw “AI output”. They prove the verification layer catches known bad output; they do not measure how often a real Gemini model produces that bad output. The live evaluation table in `05-evaluation.md` is still not collected.

### Product scope

- **One request at a time.** There is no project list, client management, or comparison of versions over time.
- **One reply at a time.** Multiple client replies can be processed one after another, but earlier reply text and rejected proposals are not kept as history.
- **Fixed template.** The brief always has the same nine headings (the last one, `other`, is optional and often empty). Custom sections, tone or language choices are not supported. The brief is deliberately plain text, not a formatted document export.
- **No share link or download.** Copy-to-clipboard only. No PDF/Word export.
- **No accounts or sync.** `localStorage` only; clearing browser data loses saved work. There is no collaboration.
- **Demo mode is canned.** It is labelled as such; it is not a live model call. Editing the request switches to live mode, which needs a key. In demo mode, **Verify answer** only works with the sample’s stored practice reply; arbitrary pasted answers need live AI.
- **Ask AI suggestions are guesses, not evidence.** Accepted suggestions stay **To be confirmed (Proposed, awaiting client)** and never count as Confirmed until the client replies and the answer is verified. In demo mode or when live AI fails, deterministic starter options are shown; these are generic presets, not tailored to the client.
- **Single-stage layout on every screen.** The workspace shows one section at a time; on phones the stage tabs wrap/scroll, and proposal details stack vertically.
- **No analytics.** We cannot see how the app is used, which is good for privacy but means usage claims must come from user testing.

### Operations and security

- **Rate limiting is best-effort only.** `/api/analyze` and `/api/assume` share an in-memory limit of 10 requests per minute per IP, but serverless instances do not share memory, so the effective limit can be higher and it resets when an instance restarts. There is still no authentication or CAPTCHA, and a determined caller could spend API quota.
- **No formal privacy review** (GDPR/DPDP/CCPA). Live text goes to Google Gemini; users are told this in three places, but there is no DPA, retention statement or age policy.
- **`localStorage` is unencrypted** and readable by anyone using the same browser profile.
- **The API key must be configured correctly.** If it is exposed through a misconfigured host or a `NEXT_PUBLIC_` variable, the privacy promise breaks; the code avoids this, but deployment configuration is outside the code’s control.
- **Hosting logs** (from Vercel or another provider) may record IP addresses and timestamps. The app itself never logs request text.

### Accessibility and testing

- No automated accessibility audit (axe/Lighthouse) or screen-reader session has been recorded yet.
- Tabs do not implement arrow-key roving tabindex.
- Automated tests cover the pure logic. UI behaviours — clipboard, storage blocking, offline handling, mobile layout — are verified by manual smoke tests; the checklist in `05-evaluation.md` tracks which have been done.
- No cross-browser test matrix has been run; development and smoke tests used Chromium. Firefox and Safari are untested.
- The interface is English-only. Hinglish input is supported, but questions and brief headings are English.

## Roadmap

Ordered roughly by value per effort.

### Next (before wider sharing)

1. **Complete user testing** (5–8 interviews) and the live-mode evaluation; publish the results in `05-evaluation.md` and tune wording lists or prompt only where evidence supports it.
2. **Shared rate limiting** (e.g. Upstash Redis or Vercel WAF) for the AI routes, plus a request-size cap at the platform level.
3. **Accessibility audit** (axe + Lighthouse + one screen-reader pass) and fix findings, including full tab keyboard behaviour.
4. **Browser matrix pass** on Firefox and Safari, especially clipboard fallback, theme persistence and `localStorage` error handling.
5. **Privacy check on the live deployment** (confirm no key in the client bundle, responses or logs) and record the result in `04-privacy-and-accessibility.md`.

### Later

6. **Export and share:** Markdown/PDF download of the brief (client-side, no data leaves the device), and optionally a share link once there is a server-side storage and deletion story.
7. **Deterministic conflict checks:** extract dates and amounts per topic and flag two different values directly in code, complementing the model’s conflict pairs.
8. **Re-check on edit:** optionally re-run the wording checks when a user edits a point, so an edited point can become Confirmed/Unclear on its own merits rather than keeping its old status.
9. **Second pass for dropped quotes:** when a point is dropped because its quote is not verbatim, ask the model once to supply an exact substring; still verify it in code.
10. **More languages:** localised question templates and brief headings, and expanded hedge/vagueness lists (Hindi, Hinglish, then others).
11. **Reply history:** keep accepted and rejected changes per reply so the brief can show where each fact came from.
12. **Project list:** save several briefs locally with names, still in the browser.
13. **Brief length and tone options:** keep the fixed headings but allow short/standard detail levels (still template-written, never AI-written).

