# 04 · Privacy and accessibility

## Privacy

### What happens to a user's text

| Situation | Where the text goes | Where it is stored |
| --- | --- | --- |
| Typing on the landing page (not yet analysed) | Nowhere | This browser’s `localStorage` (so a refresh does not lose it) |
| Analysing a sample in **demo mode** | Nowhere — canned AI output is already in the page; verification runs in the browser | `localStorage` on this device |
| Analysing own text in **live mode** | Browser → this app’s `/api/analyze` route → Google Gemini API | `localStorage` on this device; not stored on our server |
| Checking a client answer in live mode | Browser → `/api/analyze` → Google Gemini API | `localStorage` on this device; not stored on our server |
| Clicking **Suggest** (Ask AI) in live mode | Browser → `/api/assume` → Google Gemini API with the request text, topic and suggestions prompt | `localStorage` on this device; not stored on our server |
| Accepting a verified change or an AI suggestion | Nothing is sent; the change is applied locally | `localStorage` on this device |
| Pressing **Clear** | Nothing is sent | The `briefready:v2` entry is removed (theme preference `briefready:theme` is separate) |

The request body to `/api/analyze` contains only `{ text }`; the body to `/api/assume` contains `{ text, topics }`. Both are validated (1–5,000 characters; topics limited to the fixed list), rate-limited in memory, forwarded to Google Gemini using the server-side key, and returned without server-side storage. No cookies, accounts, analytics or advertising scripts are used. There is no database.

### What the user is told

- Next to the request input: a short privacy note explaining that live analysis sends the text to Google Gemini, that demo mode keeps everything in the browser, and that names, phone numbers and other personal details should be removed before pasting.
- In the footer, on every page: a reminder that request text is never logged and that live text goes to Google Gemini.
- In the review bar: whether the result came from **demo mode — canned AI output** or **live AI — Google Gemini**, so nobody mistakes one for the other after a reload.
- The answer box repeats that an answer is treated like the original request (checked against its own quotes), and that nothing changes until the user accepts.
- The **Suggest** box labels options **AI suggestion**, says they are not from the client, and states that accepting one only saves a proposal awaiting the client; the brief keeps it under **To be confirmed**.

### How the key is protected

- `GEMINI_API_KEY` and `GEMINI_MODEL` have no `NEXT_PUBLIC_` prefix. They are read only inside the Node.js route handlers (`app/api/analyze/route.ts` and `app/api/assume/route.ts`); `/api/status` checks only whether they are set.
- The browser never imports `@google/genai`; the only client code that talks to the server is `lib/client.ts`, which calls `/api/analyze` and `/api/assume`.
- Error responses never echo environment values.
- `.env*` is git-ignored, with `.env.example` as the only committed placeholder file. Real keys do not belong in the repository.

**To verify before submitting:** run a production build, open DevTools → Sources/Network while doing a live analysis, and confirm no key appears in any JS file, response header or response body. Result: Not yet collected.

### Logging

- `/api/analyze` logs only `[analyze] attempt N failed: <ErrorName>` (and sometimes the HTTP status) on failure. `/api/assume` logs `[assume] attempt N failed: <ErrorName>` in the same way. Neither logs request text, answer text, model output or headers.
- The browser client logs nothing.
- There is no server-side request logging configured by the app. Hosting providers (e.g. Vercel) keep their own access logs with URLs and metadata, not request bodies; check your provider’s data policy if this matters to you.

### Third parties and data protection

- Live mode sends text to Google’s Gemini API, so Google’s API terms and data-use policy apply to that text.
- Demo mode sends nothing.
- Before using real client material, users should remove personal data. The interface says so in three places.
- This is a prototype and has not been through a formal GDPR/DPA review. For a real product, add a privacy notice, a data-processing agreement with the AI provider, and a retention statement.

### Honest limits

- **`localStorage` is not encrypted.** Anyone with access to the same browser profile can read saved text. “Clear” removes it.
- **The server is stateless**, but hosting infrastructure may keep standard access logs. The app itself does not log text.
- **Rate limiting is best-effort only.** Both AI routes share an in-memory limit of 10 requests per minute per IP, but serverless instances do not share memory, so a caller can exceed it. There is no authentication or CAPTCHA.
- **Clipboard:** copy buttons write to the system clipboard; on shared computers the copied text stays there.

---

## Accessibility

BriefReady aims to be usable by keyboard, screen reader and on a small phone. The following measures are built in.

### Structure and language

- `<html lang="en">`; the page has a skip link (“Skip to content”) as the first focusable element, jumping to `<main id="main">`.
- Landmarks: banner header with navigation, `<main>`, contentinfo footer.
- Each page has one `<h1>` and a logical heading order (`h2` for the main sections, `h3` inside cards).
- The `<title>` reflects the page (“BriefReady — …” / “Test notebook · BriefReady”).
- Decorative icons are `aria-hidden`; meaningful controls have text or an accessible name.

### Not relying on colour

- Status is shown with three signals: a distinct colour, a distinct icon, and the word **Confirmed**, **Unclear** or **Missing**. The same is true for the conflict badge, the “Edited by you” chip, the demo/live pills and form errors.
- The coverage view uses both a colour/underline change and a legend, and reports the counts in text (“8 of 11 sentences quoted”, “3 sentences no quote touches…”).
- The active quote is marked with a solid fill and a ring, and the active point card gets a border and ring.

### Keyboard and focus

- Every interactive element is a native `button`, `a`, `textarea`, `input` or `select`, or a real checkbox inside a label. Custom-styled controls keep their native element (the checklist uses a visually hidden `<input type="checkbox">` followed by a styled box; focus goes to the real input and a visible focus ring is drawn on the box).
- Quote highlights in the request are `<button>` elements; Tab reaches each one, Enter activates it, and activating “Show quote in request” switches to the Request stage so the highlighted quote is visible.
- Stage tabs (below 1280px) use `role="tablist"` / `role="tab"` with `aria-selected`, so their state is announced. At 1280px and wider the same sections are links in the sidebar.
- The coverage toggle uses `aria-pressed`; the copy button reports state through a polite live region (“Copied”, “Copy failed”).
- The save status is a status region (“Saved in this browser”). The theme toggle has an accessible name and reflects the current theme.
- Focus outlines are defined and not removed; `:focus-visible` styling is used for custom controls.

### Forms and errors

- The request textarea has a visible label, a hint, a counter and a maximum length. The Analyse button is disabled while a request is in flight.
- Errors appear in a `role="alert"` region directly above the button, with text that says what went wrong and what to do next (missing key, missing model, network failure, timeout, too long).
- Answer and suggestion errors appear next to the relevant question in `role="alert"` regions. A 429 rate-limit response shows its friendly message through the same error path.
- Destructive actions (Clear, rebuild brief) ask for confirmation before discarding anything.

### Layout and motion

- Responsive from 360 px phones up. The workspace shows one section at a time on every screen size: a sidebar with “This brief” section links at 1280px and wider, and horizontal stage tabs (Request, Points, Brief, Questions, Checklist) with counts below 1280px. Previous/next controls sit in the footer.
- Long content wraps, and the stage panel is designed to stay readable on a phone viewport without horizontal scrolling.
- No information or functionality depends on hover: tooltips have visible equivalents or visible labels.
- `prefers-reduced-motion: reduce` disables transitions and smooth scrolling.
- Text zoom: layout is built with relative units and wrapping; long unbroken words in requests wrap (`overflow-wrap: anywhere`).
- Fonts are self-hosted via `next/font`, so text renders even if Google Fonts is unreachable at runtime.

### Contrast and reading level

- Palette: neutral light and dark UI surfaces with an indigo accent; status colours are paired with icons and labels, and both themes aim for readable contrast. **To confirm:** run a contrast checker (e.g. WebAIM or Lighthouse) on every status chip and muted caption in both themes and record the ratios. Result: Not yet collected.
- Copy avoids jargon where possible: the UI explains “Confirmed”, “Unclear” and “Missing” in plain words in the legend on the landing page.
- The interface text is English; Hinglish requests are supported as input (quotes stay in the original words, extracted point text is English).

### Known accessibility gaps

- No automated axe or Lighthouse accessibility audit has been run and recorded yet.
- No screen-reader walkthrough (NVDA, VoiceOver or TalkBack) has been logged yet.
- Tabs do not implement roving-tabindex arrow-key navigation; Tab moves between them, which is usable but not the full WAI-ARIA pattern.
- The toast-like “Copied” feedback is not announced as a status change to a live region if the button label is used as the accessible name (it is visually inside the button with `aria-live="polite"`; a screen-reader check is needed).
- Focus is not explicitly moved to the workspace when analysis finishes. The new content is next in reading order and the Points stage is selected.
- Drag/reorder of points is not implemented (not required by the current design).

### Accessibility checklist to complete before submission

| Check | How | Result |
| --- | --- | --- |
| Keyboard-only pass: land → tab to sample chip → Enter → analyse → edit a point → switch stages → copy | Manual, no mouse | Not yet collected |
| Screen reader pass on landing + workspace (NVDA on Windows or VoiceOver on macOS) | Manual | Not yet collected |
| Automated audit of `/` and `/samples` | Lighthouse or axe DevTools | Not yet collected |
| Colour contrast of status chips, muted text, legends | Contrast checker | Not yet collected |
| 200% zoom and 360 px viewport | Browser zoom + device toolbar | Not yet collected |
| Reduced motion | OS setting enabled | Not yet collected |

