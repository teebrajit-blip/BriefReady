# 02 · Architecture

## Overview

BriefReady is a single Next.js (App Router) application. Almost all of the interesting logic lives in small, pure TypeScript modules under `lib/` that can be tested without a browser or a network. The React UI (`components/`) owns state and rendering. One server route (`app/api/analyze/route.ts`) is the only place that talks to the AI provider.

```
┌──────────────────────────── Browser ────────────────────────────┐
│  app/page.tsx → BriefReadyApp (state, localStorage, handlers)   │
│      │                                                          │
│      ├─ Landing / RequestInput        (no analysis yet)         │
│      └─ Workspace                                               │
│            ├─ SourceView        request text, quote highlights, │
│            │                    coverage view                   │
│            ├─ ClientReply + ProposalCard  reply loop            │
│            ├─ ItemList / ItemCard  grouped points, edit in place│
│            └─ OutputPanel                                       │
│                  ├─ BriefEditor       editable brief            │
│                  ├─ QuestionsPanel    questions + edit + copy   │
│                  └─ ChecklistPanel    ticks, copy               │
│                                                                 │
│  Demo mode: canned AI output ──► verifyAll() in the browser     │
└─────────────────────────────────────────────────────────────────┘
                       │ live mode only: POST { text }
                       ▼
┌──────────────────────── Next.js server ─────────────────────────┐
│  app/api/analyze/route.ts                                       │
│    validate length 1..5000 → read GEMINI_API_KEY / GEMINI_MODEL │
│    → @google/genai generateContent (system prompt, JSON mode)   │
│    → AiResult (Zod) → verifyAll() → JSON { items, conflicts }   │
│    retries once on error/bad output; logs error name only       │
└─────────────────────────────────────────────────────────────────┘
                       │ HTTPS (key stays on server)
                       ▼
               Google Gemini API
```

## Technology choices

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16.5 (App Router, React 19.3) | Server route for the key, static rendering for pages, one deployable unit |
| Language | TypeScript (strict) | Shared types between server, client and tests |
| Validation | Zod 4 | `AiResult` validates model JSON; `SavedState` validates `localStorage`; topics/labels are single sources of truth |
| AI SDK | `@google/genai` 3.12 | Official Google GenAI SDK, called only from the server route |
| Tests | Vitest 5 | Fast pure-function tests with no browser or network |
| Styling | Hand-written CSS (`app/globals.css`) | No UI framework; full control for accessibility and a distinct editorial look |
| Storage | `localStorage` under `briefready:v1` | No accounts or database; work survives refresh; nothing stored on a server |

## Module map

| Module | Responsibility |
| --- | --- |
| `lib/schema.ts` | Topics (`pages`, `features`, `content`, `design`, `deadline`, `budget`, `responsibilities`, `acceptance`, optional `other`), categories, `Item`, `Conflict`, `ReplyProposal`, `MAX_REQUEST_CHARS = 5000`, `AiResult` (Zod) |
| `lib/prompt.ts` | System prompt. The model only extracts candidate points and conflict pairs — it never writes the brief and is never asked for Missing topics |
| `lib/analyse.ts` | **Verification core.** `norm`, `TENTATIVE`, `VAGUE`, `hasNegation`, `quotesTouch`, `verifyConflicts`, `analyse`, `verifyAll` |
| `lib/brief.ts` | Fixed brief template (`buildBrief`), checklist entries (`buildChecklist`), `formatChecklist` |
| `lib/questions.ts` | Question order and templates (`buildQuestions`, `formatQuestions`, `questionText`); conflicts first |
| `lib/coverage.ts` | Normalised-text-to-original mapping, quote ranges, sentence spans, coverage stats, segments for rendering |
| `lib/reply.ts` | Reply proposals (`proposeReplyChanges`), applying one (`applyProposal`), pruning conflicts a change resolved (`pruneResolvedConflicts`) |
| `lib/client.ts` | Browser-side `requestAnalysis` (timeout, friendly errors) and demo runners that call the same `verifyAll` |
| `lib/storage.ts` | Zod-validated save/load/clear, every call wrapped in `try/catch` |
| `lib/id.ts` | Short id generator for items, conflicts, proposals |
| `lib/samples/*` | 20 sample requests: request text, raw canned AI output (with deliberate mistakes for the code to catch), optional practice reply, expected labels, traits |
| `app/api/analyze/route.ts` | The only server code that touches the key and the AI provider |
| `components/BriefReadyApp.tsx` | Owns all state, hydration, persistence, live/demo calls, edit handlers; passes props down |
| `components/Workspace.tsx` | Review bar, mobile tabs, two panes; derives brief, questions, checklist via `useMemo` |

## Data flow

### 1. Analysis

1. User pastes text (limited to `MAX_REQUEST_CHARS = 5000`) and clicks **Analyse request** (disabled while busy, so a double click cannot send twice).
2. **Live:** `requestAnalysis(text)` POSTs `{ text }` to `/api/analyze` with a 45 s timeout. **Demo:** the selected sample's canned raw AI output is passed to `verifyAll(sample.ai, sample.request)` in the browser.
3. The route checks the body (`1..5000` characters), reads env vars and calls Gemini with the system prompt and `responseMimeType: "application/json"`. It parses the result with `AiResult`, calls `verifyAll(parsed, text)` and returns `{ items, conflicts }`. Any error or schema failure is retried once, then returns a generic 502.
4. The verified points and conflicts replace workspace state and `phase` becomes `"review"`.

Because the route returns *verified* data, the client does not need to trust the model either. Demo mode uses the identical `verifyAll` function, so the only difference between live and demo is where the raw model output comes from — and the UI always states which one was used.

### 2. Verification rules (`lib/analyse.ts`)

Applied in this order:

1. **Conflict pairs** (`verifyConflicts`): both `quoteA` and `quoteB` must be present in the normalised request, must differ, must not contain one another, and duplicates are removed. Only verified conflicts survive.
2. **Points** (`analyse`), per raw item:
   - drop if text or quote is empty after normalisation;
   - **drop if the quote is not found in the request** (invented quote);
   - drop duplicates (same topic + quote + text);
   - compute the containing sentence and mark the point **Unclear** if any of:
     - a `TENTATIVE` word appears in the quote *or its containing sentence* (may, might, maybe, ideally, would like, shayad, …);
     - a `VAGUE` word appears in the quote (modern, clean, soon, cheap, thoda, jaldi, …);
     - the quote contains a negation but the claimed text does not (catches “We don’t need user login” being recorded as a login feature);
     - the quote touches either side of a verified conflict.
   - Otherwise the point is Confirmed (unless the model itself already marked it unclear).
3. **Missing topics**: for each required topic with no surviving point at all, add one placeholder `{ status: "missing", category: null, quote: null, text: "No information about <topic>" }`. This runs on a fixed list in code; the model has no way to produce a Missing point.

Normalisation (`norm`) lowercases, converts curly quotes to straight quotes, and collapses whitespace, so quotes survive minor typographic differences while staying verifiable. One consequence: a point is only as good as its quote.

### 3. Derivation (pure functions, memoised in `Workspace`)

- **Brief** (`buildBrief`): intro line + one fixed heading per topic in `TOPICS` order. Confirmed points are bullets (with ` (Edited by you)` when `source === "user-edit"`); Unclear points appear as `- To be confirmed: <text>`; a topic with neither prints `- To be confirmed`. A topic that only has a Missing placeholder gets just `- To be confirmed`. No dates, budgets or facts are ever synthesised.
- **Questions** (`buildQuestions`): one question per verified conflict first (quoting both sides), then one per topic that still has an Unclear or Missing point, in the fixed order pages → features → deadline → content → acceptance → budget → responsibilities → design → other. Editing a question stores text under a stable key (`conflict:<id>` / `topic:<topic>`), so edits survive re-renders and re-analysis of proposals. **Reset to template** clears edits.
- **Checklist** (`buildChecklist`): Confirmed points with category `deliverable` or `feature` only. Ticks are keyed by item id, and copied as GitHub-style `- [x]` / `- [ ]` lines.
- **Coverage** (`computeCoverage`): sentence spans and quote ranges are computed in the original text; a sentence is “touched” if any quote range overlaps it.

### 4. Editing and the brief override

- Editing a point sets its text and `source: "user-edit"`, and marks the item `"edited by you"`. Its quote and status stay as they were.
- Editing the brief textarea stores `briefOverride` (the full text). While an override exists, changes to the points set a transient `briefStale` flag, and the editor shows a notice that the brief was edited by hand and may not reflect later point changes. **Rebuild from points** clears the override (with a confirmation).
- Saving: a single effect serialises the whole state to `localStorage`; if `localStorage` throws (private mode, quota), `saveStatus` becomes `"unavailable"` and the app keeps running in memory.

### 5. Client reply loop

1. The reply text is analysed by the same path (live `/api/analyze`, or the sample's canned reply output when the textarea still exactly matches the practice reply).
2. `proposeReplyChanges(current, replyItems)` groups incoming non-missing points by topic and emits at most one proposal per topic:
   - `fills-missing` if the topic currently has a Missing placeholder (replaces missing + unclear points in that topic);
   - `resolves-unclear` if it has Unclear points (replaces the unclear ones);
   - `addition` if the topic is fully Confirmed and the incoming point is genuinely new (different text AND different quote from every confirmed point); otherwise nothing is proposed.
3. Incoming points get `source: "client-reply"` and new ids. Nothing is applied until **Accept change**. **Reject** removes the proposal only.
4. On accept: `applyProposal` removes replaced points and appends the new ones; `pruneResolvedConflicts(items, conflicts, replaced)` drops a conflict only if the accepted change removed a point touching one side *and* no remaining point touches the other side. Conflicts the change did not touch stay open, even if new text happens to reuse similar words.

### 6. State and hydration (`BriefReadyApp`)

- Hydration starts with `hydrated = false` and a placeholder, then a mount effect loads `?sample=<id>` (if present) or saved state, and cleans the sample query with `history.replaceState`.
- `analysisMode` (`"live" | "demo"`) is persisted and shown prominently in the review bar, so a reloaded demo is never mistaken for live output.
- `Storage` writes are skipped in the initial empty state; `Clear` confirms, wipes state and calls `clearState()`.

## Next.js specifics

- `next.config.ts` enables `cacheComponents` and `partialPrefetching`. Because of `cacheComponents`, the API route must not declare `export const runtime`; it uses Node.js by default.
- The home page is a client component reading `window.location.search` inside an effect (not `useSearchParams`) so the page can stay statically prerendered with a loading placeholder, avoiding a hydration mismatch.
- `/samples` is a server component.
- Fonts (Fraunces, Geist, Geist Mono) are loaded through `next/font/google`, so they are self-hosted at build time. There is no runtime font request to Google.

## Key decisions and trade-offs

| Decision | Reason | Trade-off accepted |
| --- | --- | --- |
| Verification in code, not in the prompt | Prompts can be talked around; code checks cannot | Heuristic word lists can mislabel unusual phrasing; mitigated by showing quotes for every point |
| Model never asked for Missing topics | Removes a whole class of invented requirements | Missing topics are limited to the fixed checklist |
| Brief written by a template, not by the model | Output is fully determined by points the user can see and edit | Less fluent prose than a generated summary; users can hand-edit |
| Stateless AI routes with best-effort in-memory rate limiting, no auth | This is a prototype without accounts | Serverless instances do not share memory, so the 10 requests/minute/IP limit is not strict |
| Demo mode ships canned raw AI output | Reviewers can test the full flow with no key or network, and the verification code still runs | Demo is not a live model call; clearly labelled everywhere |
| State in `localStorage` | No backend storage, privacy-friendly | Per-browser only; no sharing or sync |
| Correct status retained for edited points | The user controls wording, not the evidence | A user can rewrite an Unclear point without changing its status; the label stays honest |

## Security notes

- `GEMINI_API_KEY` and `GEMINI_MODEL` are read only in `app/api/analyze/route.ts`; neither is `NEXT_PUBLIC_`, and the route never echoes them.
- The client never imports the Google SDK.
- Request body size is bounded by a 5000-character check before any model call.
- Error logging contains only the error class name and attempt number — never request text or model output.
- React escapes all rendered request text; the only HTML built from user text is React elements (no `dangerouslySetInnerHTML`).
