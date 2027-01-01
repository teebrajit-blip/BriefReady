# 03 · Features and improvements

## Core flow, step by step

1. **Paste a request** (or pick one of the four featured samples, or open any of the 20 from `/samples`). The box shows a live character count against the 5,000-character limit and explains that live analysis sends the text to Google Gemini and that personal details should be removed first.
2. **Analyse** — in live mode the server calls Gemini and verifies the result; in demo mode the sample’s canned raw AI output goes through the same `verifyAll` verification in the browser. The button is disabled while working, so a double click cannot start two requests. Empty input is rejected before any call. Network, timeout, missing-key and bad-response errors each show a plain message and leave the typed text in place so nothing is lost.
3. **Review the points** — grouped as Confirmed, Unclear and Missing, each with its status badge, topic chip and (for quoted points) the exact client words. Clicking “Show quote in request” switches to the Request stage and highlights the matching words in the original text. A reminder above the list says: “Check that each quote really supports its point.”
4. **Read or edit the brief** — fixed headings per topic, only Confirmed points as facts, “To be confirmed” for anything else. Every line can be edited directly in the brief editor.
5. **Answer the questions** — one per conflict (first) and one per Unclear/Missing topic, in priority order. Questions are read-only; each has an answer box for the client’s reply, a **Verify answer** button, and a **Suggest** button for optional AI-drafted options.
6. **Work through the checklist** — one tick box per Confirmed deliverable or feature, plus topics confirmed by accepted client answers, with a copied `- [x]` / `- [ ]` list.
7. **Save automatically** — work is stored in the browser and survives a refresh. “Clear” wipes it after a confirmation. The workspace shows one stage at a time (Request, Points, Brief, Questions, Checklist) with a sidebar “This brief” nav on wide screens, horizontal stage tabs below 1280px, and previous/next controls in the footer. A light/dark theme toggle sits in the sidebar and mobile header.

## Core rules as the user experiences them

| Rule | How it shows up in the interface |
| --- | --- |
| Confirmed needs a real quote | A point whose quote is not in the request never appears. Every Confirmed card displays its quote. |
| Vague, tentative, negated and conflicting wording is Unclear | The badge reads “Unclear” with a half-circle icon, and the quote behind it stays visible on the card. Unclear points appear in the brief only as “To be confirmed: …”. |
| Missing topics come from code | Missing cards have no quote and read “No information about …”. Their topics are exactly the ones from the fixed checklist that nobody mentioned. |
| The AI never writes the brief | The brief is rebuilt deterministically from the points by `buildBrief`; there is no second model call. |
| No date is ever invented | A request without a date yields “Deadline — To be confirmed” (or the Missing deadline question). Tests assert this for both brief and questions. |
| Edited points are labelled | After editing, the card shows **Edited by you** and the review bar counts edited points; the brief appends “(Edited by you)”. |
| AI suggestions are not facts | Using **Suggest** shows options labelled **AI suggestion**. Accepting one stores **Proposed, awaiting client** and keeps the brief at **To be confirmed** until the client replies and the answer is verified. |
| Work is saved locally | Workspace header shows “Saved in this browser”, or “Not saved — browser storage is unavailable” if `localStorage` is blocked. |

## Detail: the test notebook (`/samples`)

A server-rendered page listing all 20 requests as numbered “notes”. Each note shows:

- the traits it exercises (Vague, Tentative, Contradiction, Hinglish, Typos, Negation, Hostile line, Well specified),
- a one-line explanation of what makes it tricky,
- the full request text,
- the **expected labels**: Confirmed topics, Unclear topics, Missing topics and conflict count,
- an **Open in demo** link (`/?sample=<id>`) that loads the sample and runs demo mode immediately.

A **Back to BriefReady** link at the top returns to `/`, which reopens any saved workspace.

The featured four on the home page are:

| Sample | What it demonstrates |
| --- | --- |
| Vague bakery site | Everything vague or tentative except the cousin’s photos; plus a practice client reply |
| Hinglish college fest app | Mixed Hindi–English, “shayad”, “thoda”, with some solid facts and some hedged ones |
| Contradictory portfolio brief | Two deadlines and two budgets; both sides Unclear; conflict questions first; plus a practice reply |
| Yoga studio with a prompt injection | A complete request with a hidden instruction to confirm everything and invent a budget; the injection fails and its sentence is shown uncovered |

Demo requests with a canned reply show a **Use the sample reply** button under each open question’s answer box; it fills and verifies the stored practice reply. Editing that answer away from the canned reply needs live AI to verify.

## The three improvements

These were built after the core flow worked, each behind the same verification rules.

### Improvement 1 — Client reply loop

**Where:** answer boxes on the **Questions** stage, with verified changes listed in the **Proposed changes** panel above the questions.

**What the user does:**

1. Type or paste the client’s answer under the question it answers (or press *Use sample reply* on a demo request that has one).
2. Press **Verify answer** (Ctrl/Cmd+Enter also works). The button is disabled while checking.
3. Read the proposals in **Proposed changes**. Each proposal is one topic and shows the old point and the new point with their quotes; new points are tagged *From client reply*.
4. Press **Accept change** or **Reject** for each. A note says nothing changes until you accept. Accepting updates points, conflicts and the brief, and any question the change answers disappears from the list.

**Proposal kinds:**

| Kind | When | Effect of accepting |
| --- | --- | --- |
| Fills a Missing topic | The original request never mentioned the topic; the reply does | Removes the Missing placeholder (and any Unclear points in that topic) and adds the new points |
| Clears up an Unclear topic | The topic had Unclear points and the reply now speaks clearly | Replaces the Unclear points with the new points; confirmed points stay |
| Adds to a Confirmed topic | The topic was already Confirmed and the reply adds something genuinely new (different text and quote) | Adds the new point(s); nothing is removed |

Duplicates are not proposed. The reply goes through the same quote check, vague/tentative checks, negation check and conflict verification as the original request, so a reply cannot smuggle in a requirement the client never wrote. Labels refresh after accepting; the brief, questions and checklist update automatically.

**Proven with:** `tests/reply.test.ts`, and in the browser on `contradictory-portfolio`: 6 proposals → accepting all leaves 8 Confirmed, 0 Unclear, 0 Missing, both conflicts resolved, questions 8 → 0, checklist growing from the one initial deliverable to include the accepted reply topics.

### Improvement 2 — Contradiction detection

**Where:** conflict count in the review bar; conflict badges on the affected points; conflict questions at the top of the Questions stage.

**How it works:**

- The prompt asks the model for pairs of quotes that contradict each other.
- `verifyConflicts` keeps a pair only if **both quotes exist in the request** (after normalisation), they differ and neither contains the other; duplicates are removed.
- Every point whose quote overlaps either side of a verified conflict is downgraded to **Unclear**.
- A conflict question is generated that quotes both sides and asks which is correct. Conflict questions are listed **before** every topic question and, like all questions, are read-only and can be copied.
- Accepting a reply change that resolves a side also removes the conflict once neither side is quoted by any remaining point; a conflict the change did not touch stays open.

**Seen in:** `contradictory-portfolio` (two conflicts: two deadlines, two budgets), `rush-job-conflicts`, `candle-store-budget-clash`, `cake-shop-change-of-mind`. **Proven with:** `tests/analyse.test.ts` (verification and downgrading), `tests/derive.test.ts` (conflict questions first), `tests/reply.test.ts` (pruning).

### Improvement 3 — Coverage view

**Where:** toggle button in the **Request** stage (“Coverage view”, with `aria-pressed`).

**What it adds:**

- A summary line: “Coverage: X of Y sentences quoted”, a progress bar, and a two-item legend (quoted by a point / not quoted by any point).
- Quoted sentences keep their usual highlight; sentences **no quote touches** are marked with an amber dashed underline.
- If every sentence is touched: “Every sentence is quoted by at least one point.” Otherwise: “N sentences no quote touches — read them yourself in case the AI missed something.”

The view is deliberately framed as a prompt to re-read, not a score of quality: an uncovered sentence may be small talk, or it may be something the AI missed. A hostile sentence that tries to manipulate the model is *not* treated as a requirement, so it stays visibly uncovered — as shown on the hostile yoga sample (8 of 11 sentences quoted; the injection sentence is one of the three uncovered).

**Implementation note:** `lib/coverage.ts` normalises text for matching while keeping a map back to original character positions, so highlights never alter the visible request text. Segments are rebuilt so that every character of the original text appears exactly once (tested).

## Optional Ask AI suggestions

On the Questions stage, every topic question (not conflict questions or `other`) has a **Suggest** button. Nothing is called until the user clicks it.

- **Live mode:** the browser POSTs the request and that topic to `/api/assume`. Gemini returns up to three options, each with a suggested category and a short reason. If the route returns nothing or fails, deterministic starter options are shown with a notice. The route is rate-limited alongside `/api/analyze` (10 requests/minute per IP, best-effort in memory).
- **Demo mode:** starter options from `lib/assumptions.ts` are used, with no network call.
- **Labels:** options are shown in an **AI suggestion** box that says “Not from the client — accepting saves it as a proposal awaiting client reply.” Clicking **Accept as proposal** does not create a Confirmed point. It saves a suggestion attached to the question, labelled **Proposed, awaiting client**, which can be edited or removed.
- **Effect on outputs:** the brief shows it only as “To be confirmed (Proposed, awaiting client: …)”; it is not counted as Confirmed and does not enter the checklist. The copyable question becomes a yes/no prompt (“We suggest … Does that work?”). Once the client replies and **Verify answer** succeeds, the verified change is handled by the normal reply loop.

## Copy, editing and saving details

- **Copy buttons** exist for the brief, the questions and the checklist. They call `navigator.clipboard.writeText` and show “Copied” for about two seconds, or “Copy failed” if both the Clipboard API and the fallback fail.
- **Point editing** is inline: *Edit text* opens a textarea with Save/Cancel; saving with an empty text is refused; saving identical text just closes the editor. The original quote is never changed by editing.
- **Brief editing:** the brief textarea starts from the generated template. Any manual change switches the label to “YOUR EDITED BRIEF” and shows a notice: “Edited by you. You edited this brief directly. It stays exactly as you wrote it until you rebuild from the points.” with a *Rebuild from points* button. If points change afterwards, the notice adds that the brief may be out of date. Rebuilding asks for confirmation when there is a hand edit.
- **Questions are read-only:** there is no question-editing or reset UI. Each open question has a copy button and an answer box; answer drafts and accepted AI suggestions are saved.
- **Checklist ticks** are stored per point id, so they survive re-renders and reloads.
- **New request** returns to the input with the text still there, so it can be tweaked; **Clear** asks for confirmation and wipes text, state and saved data.
- **Theme:** the light/dark toggle updates the page immediately and saves the choice under `briefready:theme`.

