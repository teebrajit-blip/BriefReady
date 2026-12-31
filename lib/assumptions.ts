import { newId } from "./id";
import {
  TOPICS,
  type AssumptionOption,
  type Category,
  type Item,
  type Topic,
  type TopicAssumptions,
} from "./schema";

/**
 * Helpers for the optional "Ask AI" assumption switcher.
 *
 * Assumptions are NEVER mixed into a brief automatically. The user has to turn
 * "Ask AI" on, review the suggested options, and explicitly choose one. Any
 * accepted option keeps `source: "ai-assumption"` and `quote: null`, so it is
 * never passed off as something the client actually wrote.
 */

type Preset = { category: Category; text: string; reason: string };

const GENERIC_PRESETS: Record<Exclude<Topic, "other">, Preset[]> = {
  pages: [
    {
      category: "deliverable",
      text: "5-page site: Home, About, Services, Work/Gallery, and Contact",
      reason: "Standard scope for a small business or personal website",
    },
    {
      category: "deliverable",
      text: "Single-page scrolling landing site with Home, Highlights, About, and Contact sections",
      reason: "Fastest option when the client wants to launch quickly",
    },
    {
      category: "deliverable",
      text: "3-page core site: Home, About, and Contact",
      reason: "Minimal starter site that can grow later",
    },
  ],
  features: [
    {
      category: "feature",
      text: "Contact form with email notifications and mobile-responsive layout",
      reason: "Covers basic enquiries without building accounts or payments",
    },
    {
      category: "feature",
      text: "Contact form, WhatsApp/call button, and Google Maps embed",
      reason: "Practical for local businesses taking quick enquiries",
    },
    {
      category: "feature",
      text: "CMS-backed updates so the client can edit text and images themselves",
      reason: "Useful if the client plans to post updates regularly",
    },
  ],
  content: [
    {
      category: "responsibility",
      text: "Client supplies final text, logo, and photos before design starts",
      reason: "Avoids delays and extra copywriting scope",
    },
    {
      category: "responsibility",
      text: "Use placeholder copy and stock images until the client sends final assets",
      reason: "Lets layout and build move forward right away",
    },
    {
      category: "deliverable",
      text: "Draft starter website copy based on a short client intake form",
      reason: "Good fit if the client does not have written content ready",
    },
  ],
  design: [
    {
      category: "constraint",
      text: "Clean, minimal light theme with one brand accent colour and mobile-first layout",
      reason: "Safe default when no brand guide or reference sites exist",
    },
    {
      category: "constraint",
      text: "Follow the client's existing logo colours and fonts for visual consistency",
      reason: "Best when the client already has social or print branding",
    },
    {
      category: "deliverable",
      text: "Share one homepage mockup for approval before building the remaining pages",
      reason: "Catches style disagreements early",
    },
  ],
  deadline: [
    {
      category: "date",
      text: "Target launch in 2–3 weeks after final content and design sign-off",
      reason: "Typical timeline for a small 3–5 page website",
    },
    {
      category: "date",
      text: "Target launch in 1 week for a single-page MVP",
      reason: "Realistic only with minimal pages and ready content",
    },
    {
      category: "date",
      text: "Target launch in 4–6 weeks including content prep and revisions",
      reason: "Safer buffer for custom features or slow approvals",
    },
  ],
  budget: [
    {
      category: "constraint",
      text: "Fixed-price starter package covering design, build, and launch (hosting billed separately)",
      reason: "Clear cap for small projects with defined scope",
    },
    {
      category: "constraint",
      text: "50% deposit to start and 50% on final approval before launch",
      reason: "Standard milestone split that protects both sides",
    },
    {
      category: "constraint",
      text: "Confirm exact budget range before locking custom features",
      reason: "Keeps scope realistic if the client has not shared a number",
    },
  ],
  responsibilities: [
    {
      category: "responsibility",
      text: "Developer handles build and deployment; client owns domain, hosting account, and final copy",
      reason: "Clean ownership so the client always keeps access",
    },
    {
      category: "responsibility",
      text: "Developer sets up domain, hosting, and launch; client pays provider renewals directly",
      reason: "Helpful for non-technical clients without locking them in",
    },
    {
      category: "responsibility",
      text: "Includes 30 days of bug-fix support after launch; ongoing edits billed separately",
      reason: "Sets clear boundaries after handover",
    },
  ],
  acceptance: [
    {
      category: "constraint",
      text: "Includes 2 rounds of revisions, then sign-off in writing before going live",
      reason: "Prevents endless tweaking before launch",
    },
    {
      category: "constraint",
      text: "Final sign-off based on a live staging link tested on mobile and desktop",
      reason: "Gives a concrete checklist for approval",
    },
    {
      category: "constraint",
      text: "Additional changes requested after sign-off are quoted as a separate update",
      reason: "Protects the launch date and budget",
    },
  ],
};

/**
 * Return the topics that are still open (missing or unclear) and therefore
 * eligible for optional AI assumption suggestions.
 */
export function getOpenTopics(items: Item[]): Topic[] {
  const seen = new Set<Topic>();
  const open: Topic[] = [];

  for (const topic of TOPICS) {
    if (topic === "other") continue;
    const inTopic = items.filter((i) => i.topic === topic);
    const hasOpen = inTopic.some((i) => i.status === "missing" || i.status === "unclear");
    const hasConfirmed = inTopic.some((i) => i.status === "confirmed");
    if (hasOpen || (!hasConfirmed && inTopic.length === 0)) {
      if (!seen.has(topic)) {
        seen.add(topic);
        open.push(topic);
      }
    }
  }

  return open;
}

/**
 * Format a user-accepted suggestion as a client-friendly yes/no question.
 * Example: "Target launch in 2 weeks" -> "We suggest target launch in 2 weeks. Does that work?"
 */
export function formatSuggestionQuestion(proposalText: string): string {
  const cleaned = proposalText
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.!?]+$/, "");
  if (!cleaned) return "";
  const first = cleaned[0];
  const needsLower =
    first === first.toUpperCase() &&
    !(cleaned.length > 1 && cleaned[1] === cleaned[1].toUpperCase());
  const phrased = needsLower ? first.toLowerCase() + cleaned.slice(1) : cleaned;
  return `We suggest ${phrased}. Does that work?`;
}

/**
 * Deterministic, domain-aware preset options for a single topic, used in demo
 * mode or when live AI is unavailable. Never produces a Confirmed item.
 */
export function buildTopicPresets(topic: Topic, requestText: string): TopicAssumptions | null {
  if (topic === "other") return null;
  const lower = requestText.toLowerCase();
  const isBakeryOrCafe = /\b(bakery|cake|pastry|cafe|coffee|menu|order)\b/.test(lower);
  const isPortfolio = /\b(portfolio|freelancer|photographer|designer|resume|cv)\b/.test(lower);
  const isEventOrFest = /\b(fest|event|college|registration|ticket|club)\b/.test(lower);

  const base = [...GENERIC_PRESETS[topic]];

  if (topic === "pages" && isBakeryOrCafe) {
    base[0] = {
      category: "deliverable",
      text: "Home, Menu, Order/Custom Cakes, About, and Contact pages",
      reason: "Tailored for a bakery or cafe request",
    };
  } else if (topic === "pages" && isPortfolio) {
    base[0] = {
      category: "deliverable",
      text: "Home, Selected Work, About, and Contact pages",
      reason: "Tailored for a portfolio website",
    };
  } else if (topic === "pages" && isEventOrFest) {
    base[0] = {
      category: "deliverable",
      text: "Home, Events/Schedule, Registration, Sponsors, and Contact pages",
      reason: "Tailored for a college fest or event site",
    };
  }

  if (topic === "features" && isBakeryOrCafe) {
    base[0] = {
      category: "feature",
      text: "Menu gallery with prices plus a WhatsApp or form enquiry for cake orders",
      reason: "Simple ordering flow without full payment gateway setup",
    };
  } else if (topic === "features" && isEventOrFest) {
    base[0] = {
      category: "feature",
      text: "Event registration form with confirmation email and schedule filter",
      reason: "Covers core fest sign-ups reliably",
    };
  }

  return {
    topic,
    options: base.map((p) => ({
      id: newId(),
      topic,
      category: p.category,
      text: p.text,
      reason: p.reason,
    })),
  };
}

/**
 * Deterministic, domain-aware preset suggestions for all open topics.
 */
export function buildPresetAssumptions(items: Item[], requestText: string): TopicAssumptions[] {
  return getOpenTopics(items)
    .map((topic) => buildTopicPresets(topic, requestText))
    .filter((group): group is TopicAssumptions => group !== null);
}

/**
 * Normalize raw AI suggestion options against the requested open topics
 * so only valid, non-empty options for open topics are shown.
 */
export function normalizeAssumptions(
  suggestions: Array<{
    topic: Topic;
    options: Array<{ category: Category; text: string; reason?: string }>;
  }>,
  allowedTopics: Topic[],
): TopicAssumptions[] {
  const allowed = new Set(allowedTopics);
  const byTopic = new Map<Topic, AssumptionOption[]>();

  for (const group of suggestions) {
    if (!allowed.has(group.topic)) continue;
    const cleaned: AssumptionOption[] = [];
    const seen = new Set<string>();

    for (const opt of group.options) {
      const text = opt.text.replace(/\s+/g, " ").trim().slice(0, 220);
      if (!text) continue;
      const key = text.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);

      const reason = opt.reason?.replace(/\s+/g, " ").trim().slice(0, 140);
      cleaned.push({
        id: newId(),
        topic: group.topic,
        category: opt.category,
        text,
        ...(reason ? { reason } : {}),
      });
      if (cleaned.length >= 3) break;
    }

    if (cleaned.length > 0) {
      byTopic.set(group.topic, cleaned);
    }
  }

  return allowedTopics
    .filter((topic) => byTopic.has(topic))
    .map((topic) => ({ topic, options: byTopic.get(topic)! }));
}

