import { afterEach, describe, expect, it, vi } from "vitest";

const file = "/storage/v1/object/public/images/a.png";
const load = async (url: string, mode = "production") => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", url);
  vi.stubEnv("NODE_ENV", mode);
  return import("@/lib/cms-images");
};
afterEach(() => vi.unstubAllEnvs());

describe("article images", () => {
  it("resizes only public files from the site's own storage", async () => {
    const { isResizable } = await load("https://mine.supabase.co");
    expect(isResizable(`https://mine.supabase.co${file}`)).toBe(true);
    expect(isResizable(`https://other.supabase.co${file}`)).toBe(false);
    expect(isResizable(`http://mine.supabase.co${file}`)).toBe(false);
    expect(isResizable("https://mine.supabase.co/rest/v1/posts")).toBe(false);
    expect(isResizable("https://example.com/a.png")).toBe(false);
    expect(isResizable("/local.png")).toBe(false);
  });

  it("allows no host in production when the CMS is not configured", async () => {
    const { cmsImageHost, isResizable } = await load("");
    expect(cmsImageHost).toBeNull();
    expect(isResizable(`https://mine.supabase.co${file}`)).toBe(false);
  });
});
