import { describe, expect, it } from "vitest";
import { topicColorOf } from "@/lib/topic-color";

describe("topic colours", () => {
  const colorOf = topicColorOf([
    { name: "旅遊", color: "amber" },
    { name: "心得", color: "url(#other)" },
  ]);

  it("uses the colour chosen in the admin", () => {
    expect(colorOf("旅遊")).toBe("amber");
  });

  it("falls back to blue for an unknown colour or category", () => {
    expect(colorOf("心得")).toBe("blue");
    expect(colorOf("已刪除的分類")).toBe("blue");
  });

  it("gives an article without a category no colour", () => {
    expect(colorOf(null)).toBeUndefined();
  });
});
