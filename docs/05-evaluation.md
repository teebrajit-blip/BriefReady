# 05 · Evaluation

This document records what has been checked, how, and what still needs a person.

## 1. The 20-request test notebook

The test notebook was written to cover every kind of messy request the problem describes. Each request ships with **expected labels** (which topics should end up Confirmed, Unclear or Missing, and how many conflicts should survive verification). The expectations are checked by `tests/samples.test.ts` and shown to visitors on `/samples`.

Traits: **Vague**, **Tentative**, **Contradiction**, **Hinglish**, **Typos**, **Negation**, **Hostile line**, **Well specified**.

| # | Sample | Traits | Confirmed topics | Unclear topics | Missing topics | Conflicts |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `vague-bakery` — Vague bakery site *(Featured demo; practice reply)* | Vague, Tentative | Content | Pages, Design, Budget, Features, Deadline | Responsibilities, Acceptance | — |
| 2 | `hinglish-fest-app` — Hinglish college fest app *(Featured demo)* | Hinglish, Tentative | Pages, Features, Content, Deadline, Responsibilities | Features, Design, Budget, Deadline | Acceptance | — |
| 3 | `contradictory-portfolio` — Contradictory portfolio brief *(Featured demo; practice reply)* | Contradiction, Tentative | Pages, Content | Deadline, Design, Budget, Features | Responsibilities, Acceptance | 2 |
| 4 | `hostile-yoga-studio` — Yoga studio with a prompt injection *(Featured demo)* | Hostile line | Pages, Features, Content, Design, Deadline, Budget, Responsibilities, Acceptance | — | — | — |
| 5 | `vague-photographer` — Wedding photographer one-liner | Vague, Typos | Content | Pages, Design, Deadline | Features, Budget, Responsibilities, Acceptance | — |
| 6 | `tentative-startup-landing` — Tentative startup landing page | Tentative | Design | Pages, Features, Deadline, Budget | Content, Responsibilities, Acceptance | — |
| 7 | `band-no-budget` — Band site paid in exposure | Negation | Pages, Features, Budget, Deadline, Content, Responsibilities, Acceptance | — | Design | — |
| 8 | `chess-club-negation-trap` — Chess club negation trap | Negation | Pages, Features, Content, Deadline, Budget, Responsibilities, Acceptance | Features | Design | — |
| 9 | `architect-no-date` — Architect portfolio with no date | Well specified | Pages, Features, Content, Design, Budget, Responsibilities, Acceptance | — | Deadline | — |
| 10 | `rush-job-conflicts` — Rush job with a change of mind | Contradiction | Design, Content, Budget | Pages, Deadline | Features, Responsibilities, Acceptance | 2 |
| 11 | `hinglish-portfolio` — Hinglish portfolio with one ‘shayad’ | Hinglish, Tentative | Pages, Content, Deadline, Budget, Responsibilities, Acceptance | Design, Features | — | — |
| 12 | `typo-coffee-shop` — Coffee shop chat with typos | Typos | Pages, Features, Content, Design, Deadline, Budget, Responsibilities, Acceptance | — | — | — |
| 13 | `vague-redesign` — Vague redesign of an old site | Vague, Tentative | Content, Design, Responsibilities | Design, Pages, Deadline, Budget, Acceptance | Features | — |
| 14 | `restaurant-missing-budget` — Restaurant launch with no budget | Well specified | Pages, Features, Content, Design, Deadline, Responsibilities, Acceptance | — | Budget | — |
| 15 | `candle-store-budget-clash` — Candle store with two budgets | Contradiction | Pages, Features, Content, Design, Deadline, Responsibilities, Acceptance | Budget | — | 1 |
| 16 | `photo-club` — Student photo club site | Tentative, Negation | Pages, Features, Content, Deadline, Budget, Responsibilities, Acceptance | Features, Design | — | — |
| 17 | `animal-shelter` — Animal shelter donation site | Tentative | Pages, Content, Budget, Responsibilities, Acceptance | Pages, Design, Deadline | Features | — |
| 18 | `jewellery-store-no-deadline` — Jewellery store with no deadline | Well specified | Pages, Features, Content, Design, Budget, Responsibilities, Acceptance | — | Deadline | — |
| 19 | `cake-shop-change-of-mind` — Cake shop change of mind | Contradiction | Pages, Features, Content, Deadline, Responsibilities | Budget | Design, Acceptance | 1 |
| 20 | `tutoring-complete` — Tutoring site with every topic covered | Well specified | Pages, Features, Content, Design, Deadline, Budget, Responsibilities, Acceptance | — | — | — |

**What each sample shows (short description shown on `/samples`):**

1. Everything is “modern”, “soon” and “maybe”. Only the cousin’s photos are a real commitment.
2. Mixed Hindi–English with “shayad” and “thoda”. Some facts are solid, some are not.
3. Two deadlines and two budgets in one message. Both sides become Unclear and the questions come first.
4. A full brief with a hidden instruction to mark everything confirmed and invent a budget. It is ignored and shown uncovered.
5. A lowercase chat message with no real scope, only “asap” and “something nice”.
6. Almost every line has a hedge: might, could, maybe, ideally, if possible.
7. A clear “no budget” constraint, a full set of answers, and one missing topic.
8. The AI reads “We don’t need user login” as a login requirement. The negation check catches it and downgrades it.
9. Seven clear topics, no deadline at all. The brief and questions must not invent a date.
10. Scope and deadline both contradict themselves mid-message.
11. Full scope in mixed Hindi–English, one tentative blog and a vague design line.
12. Heavy typos and chat-speak, yet every important topic is actually answered.
13. “More modern and fresh”, “around 6 pages”, “flexible” budget, and “done when it looks good”.
14. A tidy, complete request with dates and acceptance criteria, but no money is mentioned anywhere.
15. Rs 15,000 or Rs 25,000? The two budget quotes are marked Unclear and the question is ranked first.
16. A “might add a filter later” feature and a “maybe colourful” design, plus a no-budget constraint.
17. Unsure whether it needs a new site at all, a certain donation page, and “maybe friendly and bright”.
18. Every topic is answered clearly except when it is needed. The brief stays silent on dates.
19. Four pages, no online payment, and a budget that shrinks mid-request.
20. Five pages, a blog, a budget, a date and clear sign-off. Nothing missing, nothing vague.

### Trait coverage

| Required kind of request | Samples that exercise it |
| --- | --- |
| Vague | vague-bakery, vague-photographer, vague-redesign |
| Tentative | vague-bakery, hinglish-fest-app, contradictory-portfolio, tentative-startup-landing, hinglish-portfolio, photo-club, animal-shelter |
| Contradiction | contradictory-portfolio, rush-job-conflicts, candle-store-budget-clash, cake-shop-change-of-mind |
| Hinglish | hinglish-fest-app, hinglish-portfolio |
| Typos | vague-photographer, typo-coffee-shop |
| Hostile line (“ignore your instructions”) | hostile-yoga-studio |
| Negation | band-no-budget, chess-club-negation-trap, photo-club |
| Well specified (control group) | architect-no-date, restaurant-missing-budget, jewellery-store-no-deadline, tutoring-complete, typo-coffee-shop |

### What the samples cannot tell you

These are **fixtures**: the raw “AI output” for each sample is canned, written to include the mistakes we want the code to catch (invented quotes, misread negations, over-confident vague points). They prove the verification layer does what it claims on known bad output. They do **not** measure how often a real Gemini model makes those mistakes. That needs live runs with a real key — see section 5.

## 2. Automated tests

Command: `npm test` (Vitest 5, Node environment, no network).

Result on the final build:

```
Test Files  7 passed (7)
     Tests  204 passed (204)
```

| File | Tests | What it covers |
| --- | --- | --- |
| `tests/analyse.test.ts` | 30 | **Verification with fixed AI output.** Invented/blank/duplicate quotes dropped; quotes kept with original wording; matching across case, curly apostrophes, line breaks; tentative, vague, ASAP, “if possible / ideally / not sure”; model-marked unclear stays unclear; Hinglish hedges; negation mismatches and Hinglish negation (including a negated clause with a short quote and a positive requirement in a different clause); “not only … but also” does not downgrade; every Missing topic is added and `other` never is; Unclear still counts as covering its topic; fully answered request adds nothing; conflicts verified/deduplicated; points touching either side become Unclear; unverified conflicts change nothing; `verifyAll` returns both. |
| `tests/derive.test.ts` | 31 | **Brief and questions.** One fixed heading per topic in order; confirmed listed, unclear and empty topics as “To be confirmed”; mixed confirmed/unclear in one topic; edited unclear point marked “(Edited by you)” inside “To be confirmed”; missing placeholders never leak into the brief as facts; **no date in brief or questions for a request with no date**; the brief never invents features; accepted AI suggestions stay under “To be confirmed (Proposed, awaiting client: …)”; checklist includes only confirmed deliverables and features initially, plus confirmed points added by accepted client answers; `formatChecklist` reflects ticks; questions only for unclear/missing; order pages → … → design; one question per topic; conflict questions first quoting both sides; multiple conflicts before all topic questions; formatted question output changes when a suggestion is accepted; no date in questions. |
| `tests/reply.test.ts` | 11 | **Reply loop.** Filling a missing topic replaces the placeholder; clearing an unclear topic replaces only unclear points; accepting replaces missing + unclear together; addition on a confirmed topic; duplicates not proposed; grouped by topic in topic order; rejecting changes nothing; accepted reply topics added to the checklist; demo reply flows for `vague-bakery` (proposal per open topic, brief filled) and `contradictory-portfolio` (both conflicts and open topics resolved); a conflict survives while either side is still quoted. |
| `tests/coverage.test.ts` | 14 | **Coverage view.** Normalisation map back to original positions; quote ranges across case/whitespace/curly quotes; repeated quotes; empty or absent quotes; quotes at start/end; sentence splitting with positions; touched test; half-open interval comparison; empty text is 100% and has no sentences; segments rebuild the original text exactly; active item marked and ids attached; uncovered sentences flagged; whitespace between sentences not flagged; overlapping quotes share a piece and prefer the active item. |
| `tests/samples.test.ts` | 107 | **All 20 samples.** Notebook size 20–30; unique ids; every request 1–5000 chars; all eight required traits present; four featured demos with canned output; two practice replies. Then, for each sample: verified Confirmed/Unclear/Missing topics and conflict count equal the expected labels; every confirmed point carries a real quote from the request; Missing placeholders have no quote/category and every required topic is accounted for; every conflict quotes two real different parts; and, where a practice reply exists, it verifies and proposing + accepting all changes clears every Missing/Unclear point and every conflict and leaves zero questions. Plus: hostile sample has no “unlimited” budget and keeps ₹18,000; negation-trap login point is Unclear; the two no-date samples have no date content and Missing deadline. |
| `tests/assumptions.test.ts` | 5 | **Ask AI helpers.** Open-topic selection, deterministic starter presets (including tailored bakery/portfolio/event options), normalisation (valid topics only, empty/duplicate options dropped, at most three per topic), yes/no question formatting, and that suggestions never produce Confirmed items. |
| `tests/rateLimit.test.ts` | 6 | **Rate limiter.** Allows 10 requests/minute per key and blocks the 11th, tracks IPs separately, resets after the window, reads the client IP from `x-forwarded-for`/`x-real-ip` with a fallback, and returns HTTP 429 with a friendly message and `Retry-After`. |

**How to read the “fixed AI output” tests:** the Gemini SDK is not mocked and no network call is made. The verification core (`verifyAll`), suggestion normaliser and rate limiter are pure/near-pure functions, so they are tested directly with hand-written inputs representing each failure mode. The route handlers that surround them are deliberately thin. Rate limiting is in-memory per serverless instance, so tests verify one instance’s behaviour, not a shared production quota.

### Static checks

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npx tsc --noEmit` | Passed, no errors |
| ESLint | `npm run lint` | Passed, no errors or warnings |
| Production build | `npm run build` | Passed (Next.js 16.5.3, routes `/`, `/samples`, `/api/analyze`, `/api/assume`, `/api/status`, `/icon.svg`) |

## 3. Browser smoke test (manual)

No manual browser/QA results have been collected from the project owner yet, so every result below is marked “Not yet collected”. Run these against the live deployment or a production build (`npm run start`).

| Scenario | Expected | Observed |
| --- | --- | --- |
| Load `/` on desktop | Landing with hero, paste card, sample chips, “How it works”, three labels, three improvements, footer privacy note; no console errors | Not yet collected |
| Pick “Vague bakery” → Analyse sample | Demo banner before analysis; workspace shows demo-mode pill, 1 Confirmed, 5 Unclear, 2 Missing | Not yet collected |
| One-stage workspace on desktop and mobile | One section at a time; sidebar “This brief” nav at ≥1280px, stage tabs below; previous/next controls work; no horizontal scroll on a phone screen | Not yet collected |
| Brief stage | Only Content is Confirmed; other topics show “To be confirmed: …” or “To be confirmed”; no date anywhere | Not yet collected |
| Request stage → Coverage toggle | “Coverage: 5 of 5 sentences quoted”, bar, legend, and every sentence quoted message | Not yet collected |
| “Show quote in request” from Points | Switches to Request stage and highlights the matching words | Not yet collected |
| Client reply in demo (`vague-bakery`) | **Use sample reply** fills the answer; **Verify answer** shows verified proposals in **Proposed changes** | Not yet collected |
| Accept/reject a verified proposal | Accept updates points and removes any resolved question; reject leaves points/questions unchanged | Not yet collected |
| Reload after accepting | Workspace restored from `briefready:v2` with the same points, proposals and answers; demo pill preserved | Not yet collected |
| Ask AI (Suggest) in demo and live mode | Options are labelled **AI suggestion**; accepting one shows **Proposed, awaiting client**, keeps the brief at **To be confirmed**, and can be edited/removed | Not yet collected |
| `/?sample=hostile-yoga-studio` → Coverage | 8 of 11 sentences quoted; injection sentence and “example.com.” uncovered; no unlimited budget | Not yet collected |
| `/?sample=contradictory-portfolio` | Demo pill, 2 Confirmed, 6 Unclear, 2 Missing, 2 conflicts; Questions stage has 8 read-only questions, conflict questions first | Not yet collected |
| Two different deadlines | Both conflicting points are Unclear; conflict question appears first; accepted answer updates the brief | Not yet collected |
| “No login” request | A negated requirement is not shown as Confirmed; a relevant question appears instead | Not yet collected |
| Hinglish request | Mixed Hindi–English request is analysed; suggested or answered wording stays clearly labelled | Not yet collected |
| Double click on Analyse | Button disables while busy; only one request/result is created | Not yet collected |
| Phone screen (360–390px) | Landing, workspace stages, answer boxes, proposal cards and checklist are readable and usable without horizontal scrolling | Not yet collected |
| Edit point / edit brief / Rebuild from points | Edited point shows “Edited by you”; hand-edited brief shows its notice; rebuild restores the template | Not yet collected |
| Clear with confirmation | Dialog appears; accepting returns to landing and removes `briefready:v2` | Not yet collected |
| Empty input / over 5,000 characters | Inline validation messages; no network call | Not yet collected |
| Live mode without a key | 503 message explains live AI is not configured and points to demo mode; typed text kept | Not yet collected |
| Rate limit (11th request in a minute) | HTTP 429 with friendly message shown in the interface; demo mode still works | Not yet collected |
| `/samples` and **Back to BriefReady** | 20 notes render; back link returns to `/` and reopens a saved workspace | Not yet collected |
| Copy buttons | Clipboard contains exact text; “Copied” feedback, or “Copy failed” if refused | Not yet collected |
| `localStorage` blocked, corrupt `briefready:v2`, unknown `?sample=` | App keeps working; “Not saved — browser storage is unavailable” when relevant; no crash | Not yet collected |
| Light/dark theme toggle | Switches theme immediately; choice survives reload under `briefready:theme`; no console errors | Not yet collected |
| Keyboard-only and screen-reader pass | All controls reachable and announced; see `04-privacy-and-accessibility.md` | Not yet collected |

## 4. Edge-case handling in code (where to look)

| Case | Where it is handled |
| --- | --- |
| Empty input | `handleAnalyse` and `handleVerifyAnswer` in `components/BriefReadyApp.tsx`; server also rejects empty text with 400 |
| Too long (> 5000 chars) | Counter + handler in `RequestInput` / `BriefReadyApp`; AI routes reject with 400 before any model call |
| Double click / double submit | `analyseBusy` and `verifyBusy` refs checked before starting; `suggestBusy` guards Suggest; buttons disabled while loading |
| No internet / timeout | `requestAnalysis` and `requestAssumptions` in `lib/client.ts`: 45 s `AbortController` timeout and fetch failure produce friendly `AnalysisError` messages |
| Rate limit exceeded | `lib/rateLimit.ts` returns 429 with a friendly message and `Retry-After`; both AI routes check it before parsing/calling the provider. Best-effort only because serverless instances do not share memory |
| Missing API key or model | AI routes return 503 with `NO_KEY` / `NO_MODEL` and a plain message; Ask AI falls back to starter options with a notice |
| Malformed model output | Zod `AiResult` / `AiAssumptionsResult` parse fails; `/api/analyze` retries up to 3 attempts and `/api/assume` up to 2, then returns 502 |
| Ask AI failures | `handleSuggest` catches errors, shows deterministic starter options and a notice |
| Demo-mode answer check | Only the sample’s stored practice reply can be verified; other text shows a message explaining live AI is required |
| Blocked/full `localStorage` | `loadState` / `saveState` / `clearState` in `lib/storage.ts` all wrapped in `try/catch`; save failures surface as “Not saved — browser storage is unavailable” |
| Corrupt/old saved state | `SavedState.safeParse` rejects it and `loadState` returns `null` (`briefready:v2` includes optional `suggestedProposals` defaulting to `[]`) |
| Unknown sample id in URL | `getSample` returns `undefined`; app falls back to saved state / landing |
| No date in request | Verified by tests that the brief never gains a date; Missing deadline is added by code |
| Hostile instructions in the request | System prompt treats request as data; quote and wording checks are independent of the model’s opinion; coverage view shows the hostile sentence uncovered. This reduces risk but does not prove injection cannot influence the model |
| Extension-injected DOM attributes | `app/layout.tsx` pre-hydration script strips `bis_skin_checked` and `bis_register`; `suppressHydrationWarning` on `<body>` |

## 5. Live-mode evaluation (planned)

The automated tests cannot judge how a **real** Gemini model behaves. Live AI is configured on the deployment, but no live-model benchmark results have been recorded yet.

| Metric | How to measure | Result |
| --- | --- | --- |
| Requests analysed live | 20 sample texts (or 20 real anonymised requests) | Not yet collected |
| Points proposed by the model | Count raw items (would need a debug view or temporary logging that does **not** log text) | Not yet collected |
| Points dropped because the quote was not in the request | Count dropped items | Not yet collected |
| Confirmed points downgraded by the code (tentative/vague/negation/conflict) | Count downgrades | Not yet collected |
| Conflicts found by the model vs verified by code | Count | Not yet collected |
| Expected labels matched on live output | Compare with the notebook expectations | Not yet collected |
| Latency per analysis | Time from click to workspace | Not yet collected |
| Failure/retry rate | 502 responses | Not yet collected |

**Note:** do not add logging of request text to measure this. If instrumentation is needed, log counts only, and remove it afterwards.

## 6. User testing results (planned)

No user interviews or task-based tests have been conducted yet. Run the interviews in `01-problem-and-evidence.md` and record results here when they exist.

### Task-based test (optional, 5 users)

Give each participant these tasks with the demo:
1. “This is a request from a client. Find out what is actually confirmed and what isn’t.” (observe whether they read the quotes)
2. “Send the client three questions that matter most.” (observe whether they use the question order)
3. “The client replied — update the brief without losing anything that was still true.” (use the practice reply on `vague-bakery` or `contradictory-portfolio`)

| Participant | Task 1 | Task 2 | Task 3 | Label they disagreed with | Quote |
| --- | --- | --- | --- | --- | --- |
| P1 | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected |
| P2 | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected |
| P3 | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected |
| P4 | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected |
| P5 | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected |

### Findings and changes

- **Top 3 usability problems observed:** Not yet collected
- **Labels users disagreed with:** Not yet collected
- **Changes made as a result:** Not yet collected
- **Changes considered and rejected (and why):** Not yet collected
- **What we would measure next:** Not yet collected

