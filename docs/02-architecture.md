# 02 · Architecture

## Overview

BriefReady is a single Next.js (App Router) application. Almost all of the interesting logic lives in small, pure TypeScript modules under `lib/` that can be tested without a browser or a network. The React UI (`components/`) owns state and rendering. Three server routes under `app/api/` call the AI provider or report its status; the browser never sees the key.

```
┌──────────────────────────── Browser ────────────────────────────┐
│  app/page.tsx → BriefReadyApp (state, localStorage, handlers)   │
│      │                                                          │
│      ├─ Landing / RequestInput        (no analysis yet)         │
│      └─ Workspace (one stage at a time: Request, Points, Brief, │
│          Questions, Checklist; sidebar/tabs + previous/next)    │
│            ├─ SourceView        request text, quote highlights, │
│            │                    coverage view                   │
│            ├─ ItemList / ItemCard  grouped points, edit in place│
│            ├─ BriefEditor       editable brief                  │
│            ├─ QuestionsPanel    read-only questions, answer     │
│            │                    boxes, Verify, Suggest options  │
│            ├─ ProposalCard      verified reply changes          │
│            └─ ChecklistPanel    ticks, copy                     │
│                                                                 │
│  Demo mode: canned AI output ──► verifyAll() in the browser     │
│  Ask AI suggestions: canned presets in demo; live via /api/assume│
└─────────────────────────────────────────────────────────────────┘
        │ live: POST /api/analyze      │ live: POST /api/assume
        │ (request or client answer)   │ (optional suggestion request)
        ▼                              ▼
┌──────────────────────── Next.js server ─────────────────────────┐
│  lib/rateLimit.ts: in-memory 10 req/min per IP shared by both   │
│  AI routes (best-effort only on serverless)                     │
│                                                                 │
│  app/api/analyze/route.ts                                       │
│    validate length 1..5000 → read GEMINI_API_KEY / GEMINI_MODEL │
│    → @google/genai generateContent (system prompt, JSON mode)   │
│    → AiResult (Zod) → verifyAll() → JSON { items, conflicts }   │
│    up to 3 attempts; logs error name/status only                │
│                                                                 │
│  app/api/assume/route.ts                                        │
│    validate + normalise open topics → Gemini suggestion JSON    │
│    up to 2 attempts; returns AI options, never Confirmed points │
│                                                                 │
│  app/api/status/route.ts  → { live: boolean }, no secrets       │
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
| Styling | Hand-written CSS (`app/globals.css`) | No UI framework; full control for accessibility and light/dark themes |
| Storage | `localStorage` under `briefready:v2` (theme under `briefready:theme`) | No accounts or database; work survives refresh; nothing stored on a server |

## Module map

| Module | Responsibility |
| --- | --- |
| `lib/schema.ts` | Topics (`pages`, `features`, `content`, `design`, `deadline`, `budget`, `responsibilities`, `acceptance`, optional `other`), categories, `Item`, `Conflict`, `ReplyProposal`, `SuggestedProposal`, `MAX_REQUEST_CHARS = 5000`, `AiResult`, `AiAssumptionsResult` (Zod) |
| `lib/prompt.ts` | System prompts. The extraction model only proposes candidate points and conflict pairs — it never writes the brief and is never asked for Missing topics. The Ask AI prompt proposes optional answers for open topics only |
| `lib/analyse.ts` | **Verification core.** `norm`, `TENTATIVE`, `VAGUE`, `hasNegation`, `quotesTouch`, `verifyConflicts`, `analyse`, `verifyAll` |
| `lib/brief.ts` | Fixed brief template (`buildBrief`), checklist entries (`buildChecklist`), `formatChecklist`; pending suggestions stay under “To be confirmed” |
| `lib/questions.ts` | Question order and templates (`buildQuestions`, `formatQuestions`, `questionText`); conflicts first |
| `lib/coverage.ts` | Normalised-text-to-original mapping, quote ranges, sentence spans, coverage stats, segments for rendering |
| `lib/reply.ts` | Reply proposals (`proposeReplyChanges`), applying one (`applyProposal`), pruning conflicts a change resolved (`pruneResolvedConflicts`) |
| `lib/assumptions.ts` | Ask AI helpers: open-topic selection, suggestion validation/deduplication, deterministic starter presets, yes/no question formatting |
| `lib/rateLimit.ts` | Best-effort in-memory limiter (10 requests/minute/IP shared by both AI routes), client IP extraction, 429 response helper |
| `lib/client.ts` | Browser-side `requestAnalysis` and `requestAssumptions` (timeouts, friendly errors) and demo runners that call the same `verifyAll` |
| `lib/storage.ts` | Zod-validated save/load/clear under `briefready:v2`, every call wrapped in `try/catch` |
| `lib/id.ts` | Short id generator for items, conflicts, proposals |
| `lib/samples/*` | 20 sample requests: request text, raw canned AI output (with deliberate mistakes for the code to catch), optional practice reply, expected labels, traits |
| `app/api/analyze/route.ts` | Rate limit + the only server code that sends request/answer text for extraction and verifies the result |
| `app/api/assume/route.ts` | Rate limit + optional Ask AI suggestions for open topics |
| `app/api/status/route.ts` | Returns `{ live }` based on env presence; never returns secrets |
| `components/BriefReadyApp.tsx` | Owns all state, hydration, persistence, live/demo calls, edit/suggestion handlers; passes props down |
| `components/Workspace.tsx` | Review bar, single-stage section nav, proposals panel; derives brief, questions, checklist via `useMemo` |
| `components/AppSidebar.tsx`, `MobileHeader.tsx`, `ThemeToggle.tsx` | App navigation, “This brief” section links, light/dark theme control |
| `components/QuestionsPanel.tsx` | Read-only questions, per-question answer boxes, Verify answer, Suggest options/proposals |

## Data flow

### 1. Analysis

1. User pastes text (limited to `MAX_REQUEST_CHARS = 5000`) and clicks **Analyse request** (disabled while busy, so a double click cannot send twice).
2. **Live:** `requestAnalysis(text)` POSTs `{ text }` to `/api/analyze` with a 45 s timeout. **Demo:** the selected sample's canned raw AI output is passed to `verifyAll(sample.ai, sample.request)` in the browser.
3. Both AI routes first apply the best-effort per-IP rate limit (`lib/rateLimit.ts`). `/api/analyze` then checks the body (`1..5000` characters), reads env vars and calls Gemini with the system prompt and `responseMimeType: "application/json"`. It parses the result with `AiResult`, calls `verifyAll(parsed, text)` and returns `{ items, conflicts }`. Transient errors or schema failures are retried up to three attempts, then it returns a generic 502. `/api/assume` follows the same shape for optional suggestions with up to two attempts.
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
     - the clause containing the quote is negated but the claimed text is not (catches short quotes such as `login` inside “We do not need login”, and “no payment gateway” inside “I want a site, but no payment gateway”); the clause is split on commas, semicolons, colons or `but`, so a negation in a different clause does not downgrade a positive requirement;
     - the quote touches either side of a verified conflict.
   - Otherwise the point is Confirmed (unless the model itself already marked it unclear).
3. **Missing topics**: for each required topic with no surviving point at all, add one placeholder `{ status: "missing", category: null, quote: null, text: "No information about <topic>" }`. This runs on a fixed list in code; the model has no way to produce a Missing point.

Normalisation (`norm`) lowercases, converts curly quotes to straight quotes, and collapses whitespace, so quotes survive minor typographic differences while staying verifiable. One consequence: a point is only as good as its quote.

### 3. Derivation (pure functions, memoised in `Workspace`)

- **Brief** (`buildBrief`): intro line + one fixed heading per topic in `TOPICS` order. Confirmed points are bullets (with ` (Edited by you)` when `source === "user-edit"`); Unclear points appear as `- To be confirmed: <text>`; a topic with neither prints `- To be confirmed`. A topic that only has a Missing placeholder gets just `- To be confirmed`. Accepted AI suggestions never become facts: they appear as `- To be confirmed (Proposed, awaiting client: <text>)`. No dates, budgets or facts are ever synthesised.
- **Questions** (`buildQuestions`): one question per verified conflict first (quoting both sides), then one per topic that still has an Unclear or Missing point, in the fixed order pages → features → deadline → content → acceptance → budget → responsibilities → design → other. Questions are read-only (no editing UI). User answers are stored per stable key (`conflict:<id>` / `topic:<topic>`), and an accepted AI suggestion changes only the copyable/preview wording to a yes/no prompt (`formatSuggestionQuestion`).
- **Checklist** (`buildChecklist`): Confirmed points with category `deliverable` or `feature`, plus every Confirmed point added by an accepted client answer (`source: "client-reply"`, retained via `fromReply` if its wording is later edited). Ticks are keyed by item id, and copied as GitHub-style `- [x]` / `- [ ]` lines.
- **Coverage** (`computeCoverage`): sentence spans and quote ranges are computed in the original text; a sentence is “touched” if any quote range overlaps it.

### 4. Editing, layout and the brief override

- Editing a point sets its text and `source: "user-edit"`, and marks the item `"edited by you"`. Its quote and status stay as they were.
- Editing the brief textarea stores `briefOverride` (the full text). While an override exists, changes to the points set a transient `briefStale` flag, and the editor shows a notice that the brief was edited by hand and may not reflect later point changes. **Rebuild from points** clears the override (with a confirmation).
- The workspace shows one stage at a time (`request`, `points`, `brief`, `questions`, `checklist`). `AppSidebar` shows “This brief” section links at 1280px and wider; at narrower widths the same stages appear as horizontal tabs, with previous/next controls in the footer.
- Saving: a single effect serialises the whole state to `localStorage` (`briefready:v2`); if `localStorage` throws (private mode, quota), `saveStatus` becomes `"unavailable"` and the app keeps running in memory.

### 5. Client reply loop

1. On the Questions stage, the user types or pastes an answer under a question and presses **Verify answer** (or **Use sample reply** in demo mode). In live mode the answer text POSTs to `/api/analyze`; in demo mode the sample's canned reply output is verified only when the answer matches the practice reply.
2. `proposeReplyChanges(current, replyItems)` groups incoming non-missing points by topic and emits at most one proposal per topic:
   - `fills-missing` if the topic currently has a Missing placeholder (replaces missing + unclear points in that topic);
   - `resolves-unclear` if it has Unclear points (replaces the unclear ones);
   - `addition` if the topic is fully Confirmed and the incoming point is genuinely new (different text AND different quote from every confirmed point); otherwise nothing is proposed.
3. Incoming points get `source: "client-reply"`, `fromReply: true` and new ids. Nothing is applied until **Accept change**. **Reject** removes the proposal only. Proposals are listed in the **Proposed changes** panel above the questions.
4. On accept: `applyProposal` removes replaced points and appends the new ones; `pruneResolvedConflicts(items, conflicts, replaced)` drops a conflict only if the accepted change removed a point touching one side *and* no remaining point touches the other side. Conflicts the change did not touch stay open. Any question whose topic or conflict is resolved is removed automatically, together with its stored answer.

### 6. Optional Ask AI suggestions

1. Each topic question has a **Suggest** button. Nothing runs automatically and no request is sent until it is clicked.
2. In live mode the browser calls `requestAssumptions(text, [topic])` → `POST /api/assume`. The route checks the rate limit, validates the text and open topic, calls Gemini with the Ask AI system prompt, validates the result with `AiAssumptionsResult`, normalises it to at most three non-empty options per topic, and returns `{ suggestions }`.
3. If live AI returns no options or the request fails, or in demo mode, `lib/assumptions.ts` supplies deterministic starter options and the UI labels them as starter options. This fallback is local to the browser in demo mode.
4. The user can accept an option as a **Proposed, awaiting client** suggestion attached to that question, or close the suggestions. A saved suggestion can be edited or removed. It is stored in `suggestedProposals`, never added to `items`, and never counted as Confirmed; the brief and checklist keep it under **To be confirmed** until a client answer is verified through `/api/analyze`.

### 7. State and hydration (`BriefReadyApp`)

- Hydration starts with `hydrated = false` and the landing page rendered, then a mount effect loads `?sample=<id>` (if present) or saved state (`briefready:v2`), and cleans the sample query with `history.replaceState`. The save effect does nothing until `hydrated` is true, so the empty initial landing cannot overwrite a saved draft.
- `analysisMode` (`"live" | "demo"`) is persisted and shown prominently in the review bar, so a reloaded demo is never mistaken for live output. The saved shape includes `answers`, `proposals` and `suggestedProposals`; the current stage is UI state and resets to Points after a reload.
- `Storage` writes are skipped in the initial empty state; `Clear` confirms, wipes state and calls `clearState()`.
- Theme is handled separately by `ThemeToggle` and a small init script in `app/layout.tsx`, stored under `briefready:theme` so the saved workspace is unaffected.

## Next.js specifics

- `next.config.ts` enables `cacheComponents` and `partialPrefetching`. Because of `cacheComponents`, the API routes must not declare `export const runtime`; they use Node.js by default.
- The home page is a client component that server-renders the landing page (so a plain HTML fetch sees the real content) and reads `window.location.search` plus saved state inside a mount effect (not `useSearchParams`), avoiding a hydration mismatch. A saved draft or workspace replaces the landing content after hydration; saving stays paused until then.
- `/samples` is a server component.
- Fonts (Geist, Geist Mono) are loaded through `next/font/google`, so they are self-hosted at build time. There is no runtime font request to Google.
- `/api/status` is dynamic (`connection()`), so the build does not bake in the environment’s live-AI status.
- `app/layout.tsx` includes a pre-hydration script that removes the known browser-extension attributes `bis_skin_checked` and `bis_register` before React hydrates, and sets `suppressHydrationWarning` on `<body>`; this prevents false mismatch errors from extensions while leaving real app mismatches visible.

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

- `GEMINI_API_KEY` and `GEMINI_MODEL` are read only in `app/api/analyze/route.ts` and `app/api/assume/route.ts`; `/api/status` checks only whether they are present. Neither value is `NEXT_PUBLIC_`, and no route echoes them.
- The client never imports the Google SDK.
- Request body size is bounded by a 5000-character check before any model call in both AI routes.
- Both AI routes apply the best-effort per-IP limit in `lib/rateLimit.ts` (10 requests/minute shared across both routes) before parsing/calling the provider; serverless instances do not share this in-memory map, so it is not a strict global limit.
- Error logging contains only the error class name, attempt number and sometimes HTTP status — never request text or model output.
- React escapes all rendered request text; the only HTML built from user text is React elements (no `dangerouslySetInnerHTML`).

