# BriefReady — submission pack

This folder holds the written material for submitting and presenting BriefReady. Each file is meant to stand on its own for a reviewer.

| # | Document | What it answers |
| --- | --- | --- |
| 01 | [Problem and evidence](01-problem-and-evidence.md) | What problem does this solve, for whom, and what evidence supports it? Includes the interview guide and evidence log template. |
| 02 | [Architecture](02-architecture.md) | How is it built, why is it trustworthy, where does each rule live? |
| 03 | [Features and improvements](03-features-and-improvements.md) | What can a user do, and what are the three extra improvements? |
| 04 | [Privacy and accessibility](04-privacy-and-accessibility.md) | What happens to a user's text, and how accessible is the interface? |
| 05 | [Evaluation](05-evaluation.md) | The 20 test requests, automated test results, manual QA and the user-testing template. |
| 06 | [Limitations and roadmap](06-limitations-and-roadmap.md) | What does it not do well yet, and what comes next? |
| 07 | [AI-assistance disclosure](07-ai-assistance-disclosure.md) | How AI assistance was used in building the project and in the product. |
| 08 | [Team and contributions](08-team-and-contributions.md) | Who did what (template). |
| 09 | [Demo script](09-demo-script.md) | A five-minute walkthrough to run for a reviewer or in an interview. |

## Status of each part

| Part | Status |
| --- | --- |
| Working app (core flow, reply loop, contradiction detection, coverage view) | Built and verified locally |
| 20-request test notebook with expected labels | Built; `/samples` page and `tests/samples.test.ts` |
| Automated tests (202 in 7 files) | Passing |
| TypeScript, ESLint, production build | Passing |
| Privacy notes, accessibility notes, limitations, roadmap | Written |
| Live deployment URL | https://briefready-delta-liart.vercel.app (Vercel project `briefready`) |
| Gemini API key and model | Configured server-side in Vercel (`GEMINI_API_KEY`, `GEMINI_MODEL`) and `.env.local` |
| 5–8 real user interviews | Not yet collected (guide and log in `01-problem-and-evidence.md`) |
| User-testing results and quotes | Not yet collected (tables in `05-evaluation.md`) |
| Team names, roles, contributions | Recorded in `08-team-and-contributions.md` (Teebrajit Kalita, leader; Harshita Kalita, nothing yet) |
| Final AI-disclosure wording in the team's own words | Drafted in `07-ai-assistance-disclosure.md`; the project owner will rewrite the personal statement |

Human-only items (interviews, user-testing results, manual QA/live-model evaluation, accessibility checks and final sign-off) are recorded as **Not yet collected** until a real person completes them. They cannot be filled in honestly by an automated build.

