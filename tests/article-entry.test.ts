import { describe, expect, it } from "vitest";
import { toEntry } from "@/components/blog/article";

const photo = (name: string) => `![Image](https://example.com/${name}.png)`;
const pick = (content: string, cover_image: string | null = null) =>
  toEntry(
    {
      id: 1, title: "Title", excerpt: null, content, category: null, cover_image,
      spotify_track_id: null, created_at: "2026-01-01", updated_at: "2026-01-01",
    },
    () => undefined,
  ).photo;

describe("the photo of an article in a list", () => {
  it("is the cover set in the admin, whatever the article shows", () => {
    expect(pick(photo("a"), "https://example.com/cover.png")).toBe("https://example.com/cover.png");
  });

  it("is the first photo, or the second in a story told in photos", () => {
    expect(pick(["Text", photo("a"), photo("b")].join("\n\n"))).toBe("https://example.com/a.png");
    expect(pick("abcdef".split("").map(photo).join("\n\n"))).toBe("https://example.com/b.png");
  });

  it("is the team photo for the hackathon article, not its first screenshot", () => {
    const team = "b0890473-40bb-4bac-970e-fe80e0f9e740";
    expect(pick([photo("screenshot"), photo(team)].join("\n\n"))).toContain(team);
  });

  it("is missing when the article has none", () => {
    expect(pick("Only words")).toBeNull();
  });
});
