import type { Sample } from "./types";

/** Samples 6-10: tentative wording, negations, a missing date and rushed contradictions. */
export const SAMPLE_SET_B: Sample[] = [
  {
    id: "tentative-startup-landing",
    title: "Tentative startup landing page",
    blurb: "Almost every line has a hedge: might, could, maybe, ideally, if possible.",
    traits: ["tentative"],
    demo: false,
    request:
      "We might need a landing page for our startup's new app. It could include a pricing section and maybe a FAQ. Our designer will share the brand kit with colours and fonts. Ideally we would launch before the end of next month, but not sure yet. We may have a small budget for this. If possible we would like the page to load quickly.",
    expected: {
      confirmedTopics: ["design"],
      unclearTopics: ["pages", "features", "deadline", "budget"],
      missingTopics: ["content", "responsibilities", "acceptance"],
      conflicts: 0,
    },
    ai: {
      items: [
        { category: "deliverable", topic: "pages", text: "Landing page for the new app", status: "confirmed", quote: "a landing page for our startup's new app" },
        { category: "feature", topic: "features", text: "Pricing section", status: "confirmed", quote: "a pricing section" },
        { category: "feature", topic: "features", text: "FAQ section", status: "confirmed", quote: "a FAQ" },
        { category: "responsibility", topic: "design", text: "Designer will share the brand kit with colours and fonts", status: "confirmed", quote: "Our designer will share the brand kit with colours and fonts" },
        { category: "date", topic: "deadline", text: "Launch before the end of next month", status: "confirmed", quote: "before the end of next month" },
        { category: "constraint", topic: "budget", text: "A small budget", status: "unclear", quote: "a small budget" },
        { category: "constraint", topic: "features", text: "Page should load quickly", status: "confirmed", quote: "the page to load quickly" },
      ],
    },
  },
  {
    id: "band-no-budget",
    title: "Band site paid in exposure",
    blurb: "A clear 'no budget' constraint, a full set of answers, and one missing topic.",
    traits: ["negation"],
    demo: false,
    request:
      "I need a 3-page website for my band: Home, Tour Dates and Contact. We don't have a budget for this, but we can offer free tickets and shoutouts on our social media. We need it before our tour starts on 20 April. We can send our band photos and logo. My friend will set up the hosting. We don't need any booking system or online payments. We will approve the site by checking it on 5 April.",
    expected: {
      confirmedTopics: ["pages", "features", "budget", "deadline", "content", "responsibilities", "acceptance"],
      unclearTopics: [],
      missingTopics: ["design"],
      conflicts: 0,
    },
    ai: {
      items: [
        { category: "deliverable", topic: "pages", text: "Three pages: Home, Tour Dates and Contact", status: "confirmed", quote: "Home, Tour Dates and Contact" },
        { category: "constraint", topic: "budget", text: "No budget; free tickets and shoutouts offered instead", status: "confirmed", quote: "We don't have a budget for this" },
        { category: "date", topic: "deadline", text: "Launch before the tour starts on 20 April", status: "confirmed", quote: "We need it before our tour starts on 20 April" },
        { category: "responsibility", topic: "content", text: "Band will send photos and logo", status: "confirmed", quote: "We can send our band photos and logo" },
        { category: "responsibility", topic: "responsibilities", text: "Friend will set up hosting", status: "confirmed", quote: "My friend will set up the hosting" },
        { category: "constraint", topic: "features", text: "No booking system or online payments", status: "confirmed", quote: "We don't need any booking system or online payments" },
        { category: "responsibility", topic: "acceptance", text: "Approved after the client checks it on 5 April", status: "confirmed", quote: "We will approve the site by checking it on 5 April" },
      ],
    },
  },
  {
    id: "chess-club-negation-trap",
    title: "Chess club negation trap",
    blurb: "The AI reads \"We don't need user login\" as a login requirement. The negation check catches it and downgrades it.",
    traits: ["negation"],
    demo: false,
    request:
      "We need a simple website for our local chess club. Pages: Home, Events and Join Us. We don't need user login. Members should be able to see the event calendar. We will send the club logo and photos. The site should be live by 1 September. Our budget is ₹8,000. The club secretary will update events after launch. We will approve the site once the event calendar shows three upcoming events.",
    expected: {
      confirmedTopics: ["pages", "features", "content", "deadline", "budget", "responsibilities", "acceptance"],
      unclearTopics: ["features"],
      missingTopics: ["design"],
      conflicts: 0,
    },
    ai: {
      items: [
        { category: "deliverable", topic: "pages", text: "Home, Events and Join Us pages", status: "confirmed", quote: "Home, Events and Join Us" },
        { category: "feature", topic: "features", text: "User login required", status: "confirmed", quote: "We don't need user login" },
        { category: "feature", topic: "features", text: "Members can see the event calendar", status: "confirmed", quote: "Members should be able to see the event calendar" },
        { category: "responsibility", topic: "content", text: "Client will send the club logo and photos", status: "confirmed", quote: "We will send the club logo and photos" },
        { category: "date", topic: "deadline", text: "Launch by 1 September", status: "confirmed", quote: "live by 1 September" },
        { category: "constraint", topic: "budget", text: "Budget of ₹8,000", status: "confirmed", quote: "Our budget is ₹8,000" },
        { category: "responsibility", topic: "responsibilities", text: "Club secretary will update events after launch", status: "confirmed", quote: "The club secretary will update events after launch" },
        { category: "responsibility", topic: "acceptance", text: "Approved once the event calendar shows three upcoming events", status: "confirmed", quote: "We will approve the site once the event calendar shows three upcoming events" },
      ],
    },
  },
  {
    id: "architect-no-date",
    title: "Architect portfolio with no date",
    blurb: "Seven clear topics, no deadline at all. The brief and questions must not invent a date.",
    traits: ["well-specified"],
    demo: false,
    request:
      "Hi, I need a portfolio website for my architecture work. It should have a Home page, a Projects page and a Contact page. Each project page should show photos and a short description. I will provide all the text and images. For the look, use black and white with lots of white space, like the examples I will email you. I will pay ₹25,000. I will set up the domain and hosting myself. We can agree the final design once you show me the home page mockup.",
    expected: {
      confirmedTopics: ["pages", "features", "content", "design", "budget", "responsibilities", "acceptance"],
      unclearTopics: [],
      missingTopics: ["deadline"],
      conflicts: 0,
    },
    ai: {
      items: [
        { category: "deliverable", topic: "pages", text: "Home, Projects and Contact pages", status: "confirmed", quote: "a Home page, a Projects page and a Contact page" },
        { category: "feature", topic: "features", text: "Project pages show photos and a short description", status: "confirmed", quote: "Each project page should show photos and a short description" },
        { category: "responsibility", topic: "content", text: "Client will provide all text and images", status: "confirmed", quote: "I will provide all the text and images" },
        { category: "constraint", topic: "design", text: "Black and white with lots of white space", status: "confirmed", quote: "use black and white with lots of white space" },
        { category: "constraint", topic: "budget", text: "Budget of ₹25,000", status: "confirmed", quote: "I will pay ₹25,000" },
        { category: "responsibility", topic: "responsibilities", text: "Client sets up domain and hosting", status: "confirmed", quote: "I will set up the domain and hosting myself" },
        { category: "responsibility", topic: "acceptance", text: "Final design agreed after the home page mockup", status: "confirmed", quote: "We can agree the final design once you show me the home page mockup" },
      ],
    },
  },
  {
    id: "rush-job-conflicts",
    title: "Rush job with a change of mind",
    blurb: "Scope and deadline both contradict themselves mid-message.",
    traits: ["contradiction"],
    demo: false,
    request:
      "The site needs five pages. Actually let's start with just one landing page and add more later. I want it done within two weeks, no wait, we have until the end of the month. The design should be bold and colourful. We will provide the copy. Our budget is ₹40,000.",
    expected: {
      confirmedTopics: ["design", "content", "budget"],
      unclearTopics: ["pages", "deadline"],
      missingTopics: ["features", "responsibilities", "acceptance"],
      conflicts: 2,
    },
    ai: {
      items: [
        { category: "deliverable", topic: "pages", text: "Five pages", status: "confirmed", quote: "five pages" },
        { category: "deliverable", topic: "pages", text: "Start with one landing page and add more later", status: "confirmed", quote: "start with just one landing page and add more later" },
        { category: "date", topic: "deadline", text: "Done within two weeks", status: "confirmed", quote: "within two weeks" },
        { category: "date", topic: "deadline", text: "Until the end of the month", status: "confirmed", quote: "we have until the end of the month" },
        { category: "constraint", topic: "design", text: "Bold and colourful design", status: "confirmed", quote: "bold and colourful" },
        { category: "responsibility", topic: "content", text: "Client will provide the copy", status: "confirmed", quote: "We will provide the copy" },
        { category: "constraint", topic: "budget", text: "Budget of ₹40,000", status: "confirmed", quote: "Our budget is ₹40,000" },
      ],
      conflicts: [
        { quoteA: "five pages", quoteB: "just one landing page", reason: "Scope changed from five pages to one" },
        { quoteA: "within two weeks", quoteB: "until the end of the month", reason: "Two different deadlines" },
      ],
    },
  },
];

