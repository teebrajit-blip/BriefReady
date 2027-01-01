import { describe, expect, test } from "vitest";
import { AiResult } from "@/lib/schema";

const item = (over: Record<string, unknown> = {}) => ({
  category: "responsibility",
  topic: "content",
  text: "Client sends photos",
  status: "confirmed",
  quote: "We will send photos",
  ...over,
});

describe("AiResult model output parsing", () => {
  test("maps a topic-shaped category to a valid category", () => {
    const parsed = AiResult.parse({
      items: [item({ category: "content" })],
      conflicts: [],
    });
    expect(parsed.items[0].category).toBe("responsibility");
  });

  test("accepts known values with different casing and trims whitespace", () => {
    const parsed = AiResult.parse({
      items: [item({ category: " Deliverable ", topic: " Pages ", status: " Confirmed " })],
    });
    expect(parsed.items[0]).toMatchObject({
      category: "deliverable",
      topic: "pages",
      status: "confirmed",
    });
  });

  test("still rejects unknown categories, topics and statuses", () => {
    expect(AiResult.safeParse({ items: [item({ category: "widgets" })] }).success).toBe(false);
    expect(AiResult.safeParse({ items: [item({ topic: "widgets" })] }).success).toBe(false);
    expect(AiResult.safeParse({ items: [item({ status: "maybe" })] }).success).toBe(false);
  });

  test("does not alter quotes or text", () => {
    const parsed = AiResult.parse({
      items: [item({ quote: "We will send photos", text: "Client sends photos" })],
    });
    expect(parsed.items[0].quote).toBe("We will send photos");
    expect(parsed.items[0].text).toBe("Client sends photos");
  });
});
