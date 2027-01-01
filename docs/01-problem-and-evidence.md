# 01 · Problem and evidence

## The problem

Freelancers, student teams and small clubs often start a project from a client message that is friendly but unusable as a plan:

> “A friend told me I need a website for my bakery. Something modern and clean, not too expensive. Maybe a gallery of cakes would be nice. I want it soon. My cousin can share some photos.”

Read quickly, this sounds like a brief. Read honestly, almost nothing is settled:

- “modern and clean” is a taste, not a direction.
- “not too expensive” is not a budget.
- “maybe a gallery of cakes” is not a decision.
- “soon” is not a deadline.
- Nobody has said who approves the work, what “done” means, or who handles hosting and domain.

The usual response is to run the message through a chatbot: “Make me a project brief from this.” That produces a *plausible-looking* document. The chatbot fills the gaps with typical assumptions (a contact page, a launch date, a budget, “the client will provide content”), and the freelancer cannot tell which lines came from the client and which the AI invented. Those invented lines travel into the proposal, the contract and the deadline — and become arguments later.

**The gap:** small projects have no project manager and no requirements analyst. They need the one thing an AI is bad at giving freely: an honest account of what is known, what is not, and where each claim came from.

## Who it is for

| User | Situation | What BriefReady gives them |
| --- | --- | --- |
| Freelance web designer / developer | Receives a vague WhatsApp or email enquiry | A short, honest brief and a ranked list of questions to send back before quoting |
| Student team / small agency | Kicks off a project from a client chat | Shared scope, a checklist of Confirmed deliverables, and visible gaps to raise early |
| Small club or community group | Commissioning or planning a site with a volunteer | Plain-language list of decisions still to be made (budget, owner, deadline) |

## The idea in one sentence

**The AI proposes points; our code decides what is true enough to call Confirmed.**

- Every **Confirmed** point carries a quote that must exist in the request, and the wording is checked for vague, tentative, negated or conflicting language.
- **Unclear** means the client said something, but not clearly enough to build on.
- **Missing** means an important topic was never mentioned — and only code decides that, from a fixed checklist. The model is never asked what is missing and could not invent a requirement that slips through as Missing.
- The brief is written by a fixed template from those verified points. The AI never writes prose that ends up in the brief.
- A request with no date can never produce a date.

## What counts as evidence (and what does not)

We want to be honest about what is known at each stage.

### Built into the project (verifiable now)

- **20 representative test requests** in the test notebook (`/samples`, `lib/samples/`), each with expected labels defined in its fixture (the labels the output should have), covering the situations the problem statement talks about: vague and tentative wording, contradictions, Hinglish, typos, negations, missing topics, a prompt-injection attempt, and complete requests.
- **Automated checks** that the expected labels hold for all 20 requests (`tests/samples.test.ts`) and that the verification rules behave correctly on fixed AI output (`tests/analyse.test.ts`). See `05-evaluation.md`.
- **The failure mode in the wild:** Not yet collected. No interviews or observations have been recorded yet.

### Needs real people (to complete)

The problem statement above is a hypothesis until people who write client requests confirm it. Complete the interviews below and put the answers (including anything that contradicts the hypothesis) in the evidence log.

> **To complete:** 5–8 short interviews (10–15 minutes) with freelancers, student-team leads or club organisers who have received a messy client request in the last year. **Do not** record real client names, contact details or confidential text. Use the participant's own anonymised example, or one of the sample requests.

## Interview guide (10–15 minutes)

**Before the call:** ask the participant to bring one anonymised client request they received (or use the “Vague bakery” sample). Ask permission to take notes. Do not record audio unless they clearly agree.

1. **Context (2 min)** — What kind of projects do you take on? How do clients usually first describe what they want — call, chat, email?
2. **Last messy request (3 min)** — Think of the last request that was hard to quote or start. What was missing or unclear in it? What did you do next?
3. **Current workaround (3 min)** — How do you turn that into a brief, quote or plan today? What do you copy, retype, or ask a chatbot to do? What do you check afterwards?
4. **The cost of assumptions (2 min)** — Has a guessed requirement ever caused a problem (extra work, a disagreement, a missed deadline)? What happened?
5. **Show the prototype (4 min)** — Open `/?sample=vague-bakery` (or the participant's own request in live mode, if configured and they agree). Let them read the points, brief, questions and checklist without explaining first.
   - What do you think of the labels? Which point do you disagree with most?
   - Would you send the questions to the client as they are? What would you change?
   - What would make you trust this output more — or less?
   - Is there anything you would not want sent to an AI service? (Tell them live mode sends text to Google Gemini; demo mode stays in the browser.)
6. **Closes (1 min)** — Would you use this? What is the one thing that would stop you? Is there anything I should have asked?

**After the call (within 24 hours):** fill in one row in the evidence log and write down anything that contradicted our assumptions. Note which parts of the guide were confusing.

## Evidence log

No interviews have been recorded yet.

| # | Date | Participant (role only, no names) | Setting | What they said (2–3 lines) | Label they disagreed with | Feature requested | Contradicts our hypothesis? |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected |
| 2 | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected |
| 3 | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected |
| 4 | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected |
| 5 | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected |
| 6 | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected |
| 7 | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected |
| 8 | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected | Not yet collected |

## Summary of findings

- **Number of interviews:** Not yet collected
- **How many had a vague or incomplete client request story?** Not yet collected
- **Current workarounds seen:** Not yet collected
- **Labels participants disagreed with most:** Not yet collected
- **Most requested change:** Not yet collected
- **What surprised us / contradicted the hypothesis:** Not yet collected
- **Changes made to the app because of these interviews:** Not yet collected

## Problem statement (final wording for a submission form)

> Freelancers, student teams and small clubs receive client requests that sound complete but leave out budget, deadline, ownership or sign-off. When they ask an AI to turn the message into a brief, it fills the gaps with plausible inventions, and the user cannot tell which lines came from the client. BriefReady extracts points from the request, then verifies every point in code against the original text: a point is Confirmed only if it has a real quote and no vague, tentative, negated or conflicting wording; Missing topics come from a fixed checklist in code; and the brief is written by a fixed template. The result is an editable brief that shows its evidence, a ranked list of questions for the client, and a checklist of the Confirmed deliverables, features and topics confirmed by accepted client answers.

