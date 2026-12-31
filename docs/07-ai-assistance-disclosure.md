# 07 · AI-assistance disclosure

Honesty about AI is part of the product, so it should be part of how the project is described too.

## How AI was used in the product (runtime)

| Where | What the AI does | What it never does |
| --- | --- | --- |
| Live analysis of a request or client reply (`app/api/analyze/route.ts` → Google Gemini) | Reads the text and proposes candidate points (category, topic, text, status, quote) and candidate conflict pairs, as JSON | It does not write the brief, does not decide which topics are Missing, does not decide what is Confirmed (code re-checks everything), and its output is not shown until verified |
| Demo mode | Nothing — no model call | Canned output is clearly labelled “Demo mode — canned AI output, checked by the same code” |
| Brief, questions, checklist, coverage view, reply proposals | Nothing — deterministic code | — |

Model, key and provider are configured by environment variables (`GEMINI_MODEL`, `GEMINI_API_KEY`). The provider receives the request or reply text only when a user runs live analysis; the UI says so next to the input and in the footer.

## How AI was used to build the project

> **Note for the team:** the paragraph below must be reviewed and rewritten in your own words before submission. Keep it accurate; do not claim you wrote code you did not, and do not hide that AI assistance was used if it was.

- **AI coding assistant.** An AI coding assistant (OpenCode) was used during development to help scaffold the Next.js application, draft components, CSS, tests and documentation.
- **Product decisions.** The core rules came from the build guide and were encoded as fixed requirements before/while building: the AI only proposes points; code verifies quotes, downgrades doubtful points and adds Missing topics from a fixed checklist; the brief is template-written; three improvements (reply loop with accept/reject, contradiction detection, coverage view); 20 test requests with expected labels.
- **What was checked by running it.** TypeScript (`npx tsc --noEmit`), ESLint (`npm run lint`), 202 Vitest tests across 7 files (`npm test`) and a production build (`npm run build`) all pass in the repository. The production build was also smoke-tested in a Chromium browser (see `05-evaluation.md`).
- **What the AI did not do.** It did not supply the Gemini API key, conduct user interviews, or test with real clients. (The Vercel deployment was run by the AI coding assistant at the project owner's request, using the owner's Vercel login; the Gemini key was supplied by the owner.) Those remaining human tasks are marked in the docs.
- **Debugging with AI.** During development, failing checks (for example, a Next.js 16 build error on route segment config and an ESLint rule against setting state in an effect) were diagnosed and fixed with AI assistance and re-verified by re-running the checks.

## Rules the project follows about AI and data

1. **No request text in logs.** Server logs contain only an error name and attempt number; the client logs nothing.
2. **The key never reaches the browser.** `GEMINI_API_KEY` is read only in the server route; it has no `NEXT_PUBLIC_` prefix.
3. **The user always knows when output is canned.** Demo mode is labelled in the input banner and in the review bar, and that label survives a reload because `analysisMode` is saved.
4. **The user is told when text leaves the device.** The live-mode privacy line appears under the request box and the reply box, and in the footer.
5. **The research is not faked.** Interviews, quotes and live-model results are marked as templates until real people complete them. If something was not tested, the docs say so.

## What the team must complete before submitting

- [ ] Read this disclosure and rewrite the “How AI was used to build the project” section in your own words, listing which tools you actually used and what you personally did.
- [ ] Fill in the **To be done by the team** items listed in `docs/README.md` (deploy URL, Gemini key/model, interviews, user-testing results, team roles).
- [ ] If your course, employer or competition has a specific AI-disclosure form, copy the relevant facts from here into it rather than pasting this whole document.
- [ ] Remove any placeholder text that is still unfilled (`[FILL IN: …]`, `[DATE]`, `[N]`) before submitting.

## Statement (short form for a submission form)

> AI assistance (OpenCode) was used to help build BriefReady’s code, styles, tests and documentation drafts. The project’s rules — code verifies every AI-proposed point against the original request, code alone decides which required topics are Missing, the brief is written from a fixed template, and sensitive choices such as editable outputs and accept-only reply changes — were specified by the project brief and verified with automated checks and browser smoke tests. In the running app, Google Gemini is used only for live extraction of candidate points and conflict pairs; its output is always verified by code before display, and demo mode uses clearly labelled canned output with no model call. The Gemini API key was supplied by the project owner; no interviews or user-testing results were produced by AI.
