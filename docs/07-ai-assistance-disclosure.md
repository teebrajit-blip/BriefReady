# 07 · AI-assistance disclosure

Honesty about AI is part of the product, so it should be part of how the project is described too.

## How AI was used in the product (runtime)

| Where | What the AI does | What it never does |
| --- | --- | --- |
| Live analysis of a request or client answer (`app/api/analyze/route.ts` → Google Gemini) | Reads the text and proposes candidate points (category, topic, text, status, quote) and candidate conflict pairs, as JSON | It does not write the brief, does not decide which topics are Missing, does not decide what is Confirmed (code re-checks everything), and its output is not shown until verified |
| Ask AI suggestions (`app/api/assume/route.ts` → Google Gemini) | When the user clicks **Suggest**, proposes up to three optional answers for one open topic, each with a suggested category and short reason | It never creates a Confirmed point, never adds a requirement from the client, and never writes the brief. Accepted options stay **Proposed, awaiting client** and the brief keeps them under **To be confirmed** until the client replies and the answer is verified |
| Demo mode | Nothing — no model call | Canned output is clearly labelled “Demo mode — canned AI output, checked by the same code”; Ask AI uses deterministic starter options from `lib/assumptions.ts` and labels them as suggestions |
| Brief, questions, checklist, coverage view, reply proposals | Nothing — deterministic code | — |

Model, key and provider are configured by environment variables (`GEMINI_MODEL`, `GEMINI_API_KEY`). The provider receives the request, answer or suggestion prompt only when a user runs live analysis or clicks **Suggest**; the UI says so next to the input and in the footer.

## AI tools used during development and writing

The project owner listed these tools and how they were used. Only these are recorded:

- **OpenCode (model: DeepSeek V4.1 Flash):** building the app, including code, interface, tests, documentation drafts and deployment.
- **Claude (Anthropic):** analysing the problem statement, build guide with starter code, proposal PDF, code review, list of fixes and help wording answers.
- **Google Gemini API:** used inside the app to extract requirements and conflicts from requests, and to suggest answers in “Ask AI”.

The project owner (Teebrajit Kalita) chose the project's scope and main features, directed the OpenCode build, reviewed the AI-generated code, tested the app, set up the Gemini API key, had OpenCode deploy to Vercel using the owner's account, and edited the documentation.

> **Note for the team:** the paragraphs above and the short statement below must be reviewed and rewritten in the project owner's own words before submission. Keep them accurate; do not claim work that was not done, and do not hide that AI assistance was used.

## What was checked by running it

- TypeScript (`npx tsc --noEmit`), ESLint (`npm run lint`), 202 Vitest tests across 7 files (`npm test`) and a production build (`npm run build`) pass in the repository.
- Browser/manual QA and live-model evaluation results are not yet collected; see `05-evaluation.md`.

## What AI did not do

- It did not supply the Gemini API key (the owner supplied it) and did not conduct user interviews or test with real clients. Those remaining human tasks are marked in the docs.
- The team-contribution list in `08-team-and-contributions.md` records only work actually reported by the team.

## Rules the project follows about AI and data

1. **No request text in logs.** Server logs contain only an error name, attempt number and sometimes HTTP status; the client logs nothing.
2. **The key never reaches the browser.** `GEMINI_API_KEY` is read only in the AI server routes; it has no `NEXT_PUBLIC_` prefix. `/api/status` reports only whether live AI is configured.
3. **The user always knows when output is canned.** Demo mode is labelled in the input banner and in the workspace review bar, and that label survives a reload because `analysisMode` is saved.
4. **AI suggestions are never passed off as facts.** Ask AI options are labelled **AI suggestion**, and accepted suggestions stay **Proposed, awaiting client** / **To be confirmed** until a client answer is verified.
5. **The user is told when text leaves the device.** The live-mode privacy line appears under the request box and answer boxes, and in the footer.
6. **The research is not faked.** Interviews, quotes and live-model results are marked “Not yet collected” until real people complete them. If something was not tested, the docs say so.

## What the team must complete before submitting

- [ ] Rewrite the development-assistance section and short statement in the project owner's own words.
- [ ] Complete the human items listed in `docs/README.md` (interviews, user-testing results, live-model evaluation, final review/sign-off).
- [ ] If your course, employer or competition has a specific AI-disclosure form, copy the relevant facts from here into it rather than pasting this whole document.

## Statement (short form for a submission form — draft for the owner to rewrite)

> AI assistance was used to build BriefReady. The owner directed OpenCode (DeepSeek V4.1 Flash) to build the app, including code, interface, tests, documentation drafts and deployment; Claude (Anthropic) was used to analyse the problem statement, build guide with starter code, proposal PDF, code review, list of fixes and wording answers; and the Google Gemini API is used at runtime to extract requirements and conflicts and to suggest answers in “Ask AI”. All Gemini output is verified by code before display, and Ask AI suggestions remain **To be confirmed** until the client replies and the answer is verified. The Gemini API key was supplied by the project owner. No interviews or user-testing results were produced by AI.

