import type { Sample } from "./types";

/** Samples 11-15: Hinglish scope, typo-heavy chat, a vague redesign and two conflicting budgets. */
export const SAMPLE_SET_C: Sample[] = [
  {
    id: "hinglish-portfolio",
    title: "Hinglish portfolio with one 'shayad'",
    blurb: "Full scope in mixed Hindi-English, one tentative blog and a vague design line.",
    traits: ["hinglish", "tentative"],
    demo: false,
    request:
      "Namaste, mujhe ek portfolio website chahiye. Pages: Home, About, Projects aur Contact. Mere projects ki photos main bhej dunga. Design simple aur clean rakho. Deadline 25 March hai. Payment ke liye max 12,000 dena chahta hoon. Hosting ka kharcha main uthaunga. Shayad ek blog bhi add karna hai. Kaam khatam hone ke baad main check karke approve karunga.",
    expected: {
      confirmedTopics: ["pages", "content", "deadline", "budget", "responsibilities", "acceptance"],
      unclearTopics: ["design", "features"],
      missingTopics: [],
      conflicts: 0,
    },
    ai: {
      items: [
        { category: "deliverable", topic: "pages", text: "Home, About, Projects and Contact pages", status: "confirmed", quote: "Home, About, Projects aur Contact" },
        { category: "responsibility", topic: "content", text: "Client will send project photos", status: "confirmed", quote: "Mere projects ki photos main bhej dunga" },
        { category: "constraint", topic: "design", text: "Simple and clean design", status: "confirmed", quote: "Design simple aur clean rakho" },
        { category: "date", topic: "deadline", text: "Deadline is 25 March", status: "confirmed", quote: "Deadline 25 March hai" },
        { category: "constraint", topic: "budget", text: "Maximum ₹12,000", status: "confirmed", quote: "Payment ke liye max 12,000 dena chahta hoon" },
        { category: "responsibility", topic: "responsibilities", text: "Client will pay for hosting", status: "confirmed", quote: "Hosting ka kharcha main uthaunga" },
        { category: "feature", topic: "features", text: "Blog section", status: "unclear", quote: "ek blog bhi add karna hai" },
        { category: "responsibility", topic: "acceptance", text: "Client will check and approve when the work is done", status: "confirmed", quote: "Kaam khatam hone ke baad main check karke approve karunga" },
      ],
    },
  },
  {
    id: "typo-coffee-shop",
    title: "Coffee shop chat with typos",
    blurb: "Heavy typos and chat-speak, yet every important topic is actually answered.",
    traits: ["typos"],
    demo: false,
    request:
      "hi i nede a wbsit for my cofee shop. menu page + abt us page. sumthin warm n cozy pls. i hv logo and picz. need it b4 diwali. wil pay 10k. i wil do doman. no online ordring needed. wil aprove after seeing menu page.",
    expected: {
      confirmedTopics: ["pages", "features", "content", "design", "deadline", "budget", "responsibilities", "acceptance"],
      unclearTopics: [],
      missingTopics: [],
      conflicts: 0,
    },
    ai: {
      items: [
        { category: "deliverable", topic: "pages", text: "Menu page and About Us page", status: "confirmed", quote: "menu page + abt us page" },
        { category: "constraint", topic: "design", text: "Warm and cosy look", status: "confirmed", quote: "warm n cozy" },
        { category: "responsibility", topic: "content", text: "Client has a logo and photos", status: "confirmed", quote: "i hv logo and picz" },
        { category: "date", topic: "deadline", text: "Before Diwali", status: "confirmed", quote: "b4 diwali" },
        { category: "constraint", topic: "budget", text: "Budget of ₹10k", status: "confirmed", quote: "wil pay 10k" },
        { category: "responsibility", topic: "responsibilities", text: "Client will handle the domain", status: "confirmed", quote: "i wil do doman" },
        { category: "constraint", topic: "features", text: "No online ordering needed", status: "confirmed", quote: "no online ordring needed" },
        { category: "responsibility", topic: "acceptance", text: "Approved after seeing the menu page", status: "confirmed", quote: "wil aprove after seeing menu page" },
      ],
    },
  },
  {
    id: "vague-redesign",
    title: "Vague redesign of an old site",
    blurb: "'More modern and fresh', 'around 6 pages', 'flexible' budget, and 'done when it looks good'.",
    traits: ["vague", "tentative"],
    demo: false,
    request:
      "Hi, we have an old website that looks outdated. Can you redesign it to look more modern and fresh? It has around 6 pages but I'm not sure which ones. Keep the content mostly the same. We don't have brand colours, so you can choose. I think we need it in about a month. Budget is flexible. Our current developer will give you access. We'll know it's done when it looks good.",
    expected: {
      confirmedTopics: ["content", "design", "responsibilities"],
      unclearTopics: ["design", "pages", "deadline", "budget", "acceptance"],
      missingTopics: ["features"],
      conflicts: 0,
    },
    ai: {
      items: [
        { category: "constraint", topic: "design", text: "Redesign to look more modern and fresh", status: "confirmed", quote: "more modern and fresh" },
        { category: "deliverable", topic: "pages", text: "Redesign the existing site (about 6 pages)", status: "confirmed", quote: "It has around 6 pages" },
        { category: "constraint", topic: "content", text: "Keep the existing content mostly the same", status: "confirmed", quote: "Keep the content mostly the same" },
        { category: "constraint", topic: "design", text: "No brand colours yet; designer can choose", status: "confirmed", quote: "We don't have brand colours" },
        { category: "date", topic: "deadline", text: "Needed in about a month", status: "confirmed", quote: "in about a month" },
        { category: "constraint", topic: "budget", text: "Flexible budget", status: "confirmed", quote: "Budget is flexible" },
        { category: "responsibility", topic: "responsibilities", text: "Current developer will give access", status: "confirmed", quote: "Our current developer will give you access" },
        { category: "responsibility", topic: "acceptance", text: "Done when it looks good", status: "unclear", quote: "it looks good" },
      ],
    },
  },
  {
    id: "restaurant-missing-budget",
    title: "Restaurant launch with no budget",
    blurb: "A tidy, complete request with dates and acceptance criteria, but no money is mentioned anywhere.",
    traits: ["well-specified"],
    demo: false,
    request:
      "We need a website for our new restaurant, Spice Route. It should have Home, Menu, Reservations and Contact pages. The menu should be easy to update because prices change every week. We will send the food photos and our logo. Use warm colours and our existing logo for the design. We open on 12 July, so the site must be ready by 5 July. My nephew will handle the domain and hosting. We will approve the site once we can make a test reservation and see the menu page on a phone.",
    expected: {
      confirmedTopics: ["pages", "features", "content", "design", "deadline", "responsibilities", "acceptance"],
      unclearTopics: [],
      missingTopics: ["budget"],
      conflicts: 0,
    },
    ai: {
      items: [
        { category: "deliverable", topic: "pages", text: "Home, Menu, Reservations and Contact pages", status: "confirmed", quote: "Home, Menu, Reservations and Contact pages" },
        { category: "feature", topic: "features", text: "Menu that is easy to update (prices change weekly)", status: "confirmed", quote: "The menu should be easy to update because prices change every week" },
        { category: "responsibility", topic: "content", text: "Client sends food photos and logo", status: "confirmed", quote: "We will send the food photos and our logo" },
        { category: "constraint", topic: "design", text: "Warm colours with the existing logo", status: "confirmed", quote: "Use warm colours and our existing logo for the design" },
        { category: "date", topic: "deadline", text: "Launch by 5 July (restaurant opens 12 July)", status: "confirmed", quote: "the site must be ready by 5 July" },
        { category: "responsibility", topic: "responsibilities", text: "Nephew handles the domain and hosting", status: "confirmed", quote: "My nephew will handle the domain and hosting" },
        { category: "responsibility", topic: "acceptance", text: "Approved after a test reservation works and the menu page works on a phone", status: "confirmed", quote: "We will approve the site once we can make a test reservation and see the menu page on a phone" },
      ],
    },
  },
  {
    id: "candle-store-budget-clash",
    title: "Candle store with two budgets",
    blurb: "Rs 15,000 or Rs 25,000? The two budget quotes are marked Unclear and the question is ranked first.",
    traits: ["contradiction"],
    demo: false,
    request:
      "Hello! I'm starting a small online store for handmade candles. I need a store with product pages, a cart and a contact page. Please quote for a budget of Rs 15,000. Hmm, actually my sister says we can go up to Rs 25,000 if needed. I will share product photos and descriptions. The look should feel calm and natural, like a spa. I want to launch by 30 November. I will manage Instagram and you will handle the website, payments setup and hosting. I will approve it after placing one test order myself.",
    expected: {
      confirmedTopics: ["pages", "features", "content", "design", "deadline", "responsibilities", "acceptance"],
      unclearTopics: ["budget"],
      missingTopics: [],
      conflicts: 1,
    },
    ai: {
      items: [
        { category: "deliverable", topic: "pages", text: "An online store with product pages, a cart and a contact page", status: "confirmed", quote: "product pages, a cart and a contact page" },
        { category: "feature", topic: "features", text: "Shopping cart", status: "confirmed", quote: "a cart" },
        { category: "constraint", topic: "budget", text: "Budget of Rs 15,000", status: "confirmed", quote: "a budget of Rs 15,000" },
        { category: "constraint", topic: "budget", text: "Budget up to Rs 25,000", status: "confirmed", quote: "we can go up to Rs 25,000 if needed" },
        { category: "responsibility", topic: "content", text: "Client shares product photos and descriptions", status: "confirmed", quote: "I will share product photos and descriptions" },
        { category: "constraint", topic: "design", text: "Calm, natural spa-like look", status: "confirmed", quote: "calm and natural, like a spa" },
        { category: "date", topic: "deadline", text: "Launch by 30 November", status: "confirmed", quote: "I want to launch by 30 November" },
        { category: "responsibility", topic: "responsibilities", text: "Client handles Instagram; freelancer handles website, payments setup and hosting", status: "confirmed", quote: "I will manage Instagram and you will handle the website, payments setup and hosting" },
        { category: "responsibility", topic: "acceptance", text: "Approved after the client places one test order", status: "confirmed", quote: "I will approve it after placing one test order myself" },
      ],
      conflicts: [
        { quoteA: "a budget of Rs 15,000", quoteB: "we can go up to Rs 25,000 if needed", reason: "Two different budgets" },
      ],
    },
  },
];

