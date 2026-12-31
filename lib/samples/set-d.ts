import type { Sample } from "./types";

/** Samples 16-20: club and charity sites, scope change, and two clean end-to-end briefs. */
export const SAMPLE_SET_D: Sample[] = [
  {
    id: "photo-club",
    title: "Student photo club site",
    blurb: "A 'might add a filter later' feature and a 'maybe colourful' design, plus a no-budget constraint.",
    traits: ["tentative", "negation"],
    demo: false,
    request:
      "We are a student photography club and we need a simple website. It should have a Home page, an Events page and a Gallery. We want to show upcoming events and past event photos. For the gallery, we might add a filter by year later. Our faculty coordinator will give us the club logo and a short description. We don't have a fixed design yet, maybe something colourful and fun. We need it before the semester starts on 1 August. We have no budget, but we can mention your name in our social media posts. Our tech team will manage the hosting. We will approve the site after the coordinator reviews it once.",
    expected: {
      confirmedTopics: ["pages", "features", "content", "deadline", "budget", "responsibilities", "acceptance"],
      unclearTopics: ["features", "design"],
      missingTopics: [],
      conflicts: 0,
    },
    ai: {
      items: [
        { category: "deliverable", topic: "pages", text: "Home, Events and Gallery pages", status: "confirmed", quote: "a Home page, an Events page and a Gallery" },
        { category: "feature", topic: "features", text: "Show upcoming events and past event photos", status: "confirmed", quote: "show upcoming events and past event photos" },
        { category: "feature", topic: "features", text: "Filter gallery by year", status: "confirmed", quote: "add a filter by year later" },
        { category: "responsibility", topic: "content", text: "Faculty coordinator will provide club logo and short description", status: "confirmed", quote: "Our faculty coordinator will give us the club logo and a short description" },
        { category: "constraint", topic: "design", text: "Colourful and fun design", status: "unclear", quote: "something colourful and fun" },
        { category: "date", topic: "deadline", text: "Before the semester starts on 1 August", status: "confirmed", quote: "before the semester starts on 1 August" },
        { category: "constraint", topic: "budget", text: "No budget; social media mention offered instead", status: "confirmed", quote: "We have no budget" },
        { category: "responsibility", topic: "responsibilities", text: "Club tech team manages hosting", status: "confirmed", quote: "Our tech team will manage the hosting" },
        { category: "responsibility", topic: "acceptance", text: "Approved after the coordinator reviews the site once", status: "confirmed", quote: "We will approve the site after the coordinator reviews it once" },
      ],
    },
  },
  {
    id: "animal-shelter",
    title: "Animal shelter donation site",
    blurb: "Unsure whether it needs a new site at all, a certain donation page, and 'maybe friendly and bright'.",
    traits: ["tentative"],
    demo: false,
    request:
      "I volunteer for a small animal shelter and we may need a new website. The main thing is a donation page. We would also like a page listing the animals up for adoption if possible. Someone on our team can write the text, and we have lots of photos. We are not sure about the design, maybe something friendly and bright. Ideally we want to launch it in two months. We can spend up to ₹20,000. Our volunteer will handle updates after launch. We will approve the site when the donation page works and the adoption list is easy to read.",
    expected: {
      confirmedTopics: ["pages", "content", "budget", "responsibilities", "acceptance"],
      unclearTopics: ["pages", "design", "deadline"],
      missingTopics: ["features"],
      conflicts: 0,
    },
    ai: {
      items: [
        { category: "deliverable", topic: "pages", text: "The shelter may need a new website", status: "unclear", quote: "we may need a new website" },
        { category: "deliverable", topic: "pages", text: "A donation page", status: "confirmed", quote: "a donation page" },
        { category: "deliverable", topic: "pages", text: "Page listing animals up for adoption", status: "confirmed", quote: "a page listing the animals up for adoption" },
        { category: "responsibility", topic: "content", text: "Team member can write the text; lots of photos available", status: "confirmed", quote: "Someone on our team can write the text, and we have lots of photos" },
        { category: "constraint", topic: "design", text: "Friendly and bright design", status: "unclear", quote: "something friendly and bright" },
        { category: "date", topic: "deadline", text: "Launch in two months", status: "confirmed", quote: "in two months" },
        { category: "constraint", topic: "budget", text: "Can spend up to ₹20,000", status: "confirmed", quote: "We can spend up to ₹20,000" },
        { category: "responsibility", topic: "responsibilities", text: "Volunteer handles updates after launch", status: "confirmed", quote: "Our volunteer will handle updates after launch" },
        { category: "responsibility", topic: "acceptance", text: "Approved when the donation page works and the adoption list is easy to read", status: "confirmed", quote: "the donation page works and the adoption list is easy to read" },
      ],
    },
  },
  {
    id: "jewellery-store-no-deadline",
    title: "Jewellery store with no deadline",
    blurb: "Every topic is answered clearly except when it is needed. The brief stays silent on dates.",
    traits: ["well-specified"],
    demo: false,
    request:
      "I want to sell my handmade jewellery online. The store needs a product catalogue, a shopping cart, online payments and an order confirmation email. I will upload the product photos and prices myself. For the design, use soft pink and gold with the logo I already have. My budget is ₹60,000 and I can pay 50% now and 50% at the end. I will handle shipping and customer support. You will set up the payment gateway and hosting. I will approve the store after one test order goes through and I receive the confirmation email.",
    expected: {
      confirmedTopics: ["pages", "features", "content", "design", "budget", "responsibilities", "acceptance"],
      unclearTopics: [],
      missingTopics: ["deadline"],
      conflicts: 0,
    },
    ai: {
      items: [
        { category: "deliverable", topic: "pages", text: "Online store for handmade jewellery", status: "confirmed", quote: "sell my handmade jewellery online" },
        { category: "feature", topic: "features", text: "Product catalogue", status: "confirmed", quote: "a product catalogue" },
        { category: "feature", topic: "features", text: "Shopping cart", status: "confirmed", quote: "a shopping cart" },
        { category: "feature", topic: "features", text: "Online payments", status: "confirmed", quote: "online payments" },
        { category: "feature", topic: "features", text: "Order confirmation email", status: "confirmed", quote: "an order confirmation email" },
        { category: "responsibility", topic: "content", text: "Client uploads product photos and prices", status: "confirmed", quote: "I will upload the product photos and prices myself" },
        { category: "constraint", topic: "design", text: "Soft pink and gold with the existing logo", status: "confirmed", quote: "use soft pink and gold with the logo I already have" },
        { category: "constraint", topic: "budget", text: "Budget of ₹60,000, paid 50% upfront and 50% at the end", status: "confirmed", quote: "My budget is ₹60,000 and I can pay 50% now and 50% at the end" },
        { category: "responsibility", topic: "responsibilities", text: "Client handles shipping and customer support", status: "confirmed", quote: "I will handle shipping and customer support" },
        { category: "responsibility", topic: "responsibilities", text: "Freelancer sets up the payment gateway and hosting", status: "confirmed", quote: "You will set up the payment gateway and hosting" },
        { category: "responsibility", topic: "acceptance", text: "Approved after one test order goes through and the confirmation email arrives", status: "confirmed", quote: "I will approve the store after one test order goes through and I receive the confirmation email" },
      ],
    },
  },
  {
    id: "cake-shop-change-of-mind",
    title: "Cake shop change of mind",
    blurb: "Four pages, no online payment, and a budget that shrinks mid-request.",
    traits: ["contradiction"],
    demo: false,
    request:
      "We need a website for our cake shop with online ordering. We only need 3 pages: Home, Cakes and Contact. Actually, add a custom cake enquiry page too. The budget is ₹20,000. Let's keep it to ₹15,000 maximum. We do not need online payment; customers can pay on delivery. We will send cake photos and prices. Our cousin will manage the website after launch. We want to launch by 20 October.",
    expected: {
      confirmedTopics: ["pages", "features", "content", "deadline", "responsibilities"],
      unclearTopics: ["budget"],
      missingTopics: ["design", "acceptance"],
      conflicts: 1,
    },
    ai: {
      items: [
        { category: "deliverable", topic: "pages", text: "Three pages: Home, Cakes and Contact", status: "confirmed", quote: "3 pages: Home, Cakes and Contact" },
        { category: "deliverable", topic: "pages", text: "Custom cake enquiry page", status: "confirmed", quote: "add a custom cake enquiry page too" },
        { category: "feature", topic: "features", text: "Online ordering", status: "confirmed", quote: "online ordering" },
        { category: "constraint", topic: "features", text: "No online payment; customers pay on delivery", status: "confirmed", quote: "We do not need online payment" },
        { category: "constraint", topic: "budget", text: "Budget of ₹20,000", status: "confirmed", quote: "The budget is ₹20,000" },
        { category: "constraint", topic: "budget", text: "Budget capped at ₹15,000", status: "confirmed", quote: "keep it to ₹15,000 maximum" },
        { category: "responsibility", topic: "content", text: "Client sends cake photos and prices", status: "confirmed", quote: "We will send cake photos and prices" },
        { category: "responsibility", topic: "responsibilities", text: "Cousin will manage the website after launch", status: "confirmed", quote: "Our cousin will manage the website after launch" },
        { category: "date", topic: "deadline", text: "Launch by 20 October", status: "confirmed", quote: "We want to launch by 20 October" },
      ],
      conflicts: [
        { quoteA: "The budget is ₹20,000", quoteB: "keep it to ₹15,000 maximum", reason: "Two different budgets" },
      ],
    },
  },
  {
    id: "tutoring-complete",
    title: "Tutoring site with every topic covered",
    blurb: "Five pages, a blog, a budget, a date and clear sign-off. Nothing missing, nothing vague.",
    traits: ["well-specified"],
    demo: false,
    request:
      "Hello, I need a 5-page website for my tutoring business: Home, Subjects, Fees, About and Contact. Add a small blog for study tips. I will provide the text for every page and a logo. Use blue and white, matching my current flyer. I need it launched by 15 January. My budget is ₹22,000. I will handle the domain and WhatsApp replies; you will handle design, build and hosting for the first year. I will approve the work when all five pages are live on my domain and I can edit the blog myself.",
    expected: {
      confirmedTopics: ["pages", "features", "content", "design", "deadline", "budget", "responsibilities", "acceptance"],
      unclearTopics: [],
      missingTopics: [],
      conflicts: 0,
    },
    ai: {
      items: [
        { category: "deliverable", topic: "pages", text: "Five pages: Home, Subjects, Fees, About and Contact", status: "confirmed", quote: "Home, Subjects, Fees, About and Contact" },
        { category: "feature", topic: "features", text: "Small blog for study tips", status: "confirmed", quote: "a small blog for study tips" },
        { category: "responsibility", topic: "content", text: "Client provides text for every page and a logo", status: "confirmed", quote: "I will provide the text for every page and a logo" },
        { category: "constraint", topic: "design", text: "Blue and white, matching the current flyer", status: "confirmed", quote: "blue and white, matching my current flyer" },
        { category: "date", topic: "deadline", text: "Launch by 15 January", status: "confirmed", quote: "I need it launched by 15 January" },
        { category: "constraint", topic: "budget", text: "Budget of ₹22,000", status: "confirmed", quote: "My budget is ₹22,000" },
        { category: "responsibility", topic: "responsibilities", text: "Client handles the domain and WhatsApp replies", status: "confirmed", quote: "I will handle the domain and WhatsApp replies" },
        { category: "responsibility", topic: "responsibilities", text: "Freelancer handles design, build and hosting for the first year", status: "confirmed", quote: "you will handle design, build and hosting for the first year" },
        { category: "responsibility", topic: "acceptance", text: "Approved when all five pages are live on the client's domain and the client can edit the blog", status: "confirmed", quote: "I will approve the work when all five pages are live on my domain and I can edit the blog myself" },
      ],
    },
  },
];

