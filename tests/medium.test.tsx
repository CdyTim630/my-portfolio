import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/client", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/public", () => ({ createPublicClient: vi.fn() }));

import MediumPanel from "@/app/admin/MediumPanel";
import { isMediumStoryUrl, mediumImportUrl, toPortableHtml } from "@/lib/medium";
import { getMediumUrl } from "@/lib/public-content";
import { siteUrl } from "@/lib/seo";
import { createClient } from "@/lib/supabase/client";
import { createPublicClient } from "@/lib/supabase/public";

const story = "https://medium.com/@tim/a-story-123abc";
const post = { id: 15, title: "A note", content: "## Problem\n\n[Projects](/projects)" };

function mockUpdate(error: { code: string } | null) {
  const update = vi.fn();
  const query = { update: (values: unknown) => { update(values); return query; }, eq: () => query, select: () => query, single: async () => ({ error }) };
  vi.mocked(createClient).mockReturnValue({ from: () => query } as unknown as ReturnType<typeof createClient>);
  return update;
}

function mockRead(result: unknown) {
  const query = { select: () => query, eq: () => query, maybeSingle: async () => result };
  vi.mocked(createPublicClient).mockReturnValue({ from: () => query } as unknown as NonNullable<ReturnType<typeof createPublicClient>>);
}

function save(value: string) {
  fireEvent.change(screen.getByLabelText(/貼回 Medium 文章網址/), { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: "儲存" }));
}

describe("Medium story URLs", () => {
  it.each([story, "https://tim.medium.com/a-story-123abc", "https://medium.com/p/123abc"])("accepts %s", (url) => {
    expect(isMediumStoryUrl(url)).toBe(true);
  });

  it.each([
    null, "", "javascript:alert(1)", "http://medium.com/p/123abc", "https://medium.com", "https://medium.com.attacker.example/p/1",
    "https://notmedium.com/p/1", "https://medium.com/p/123abc/edit", "https://medium.com/new-story", mediumImportUrl,
  ])("rejects %s", (url) => {
    expect(isMediumStoryUrl(url)).toBe(false);
  });
});

it("makes relative links and images absolute without changing the source element", () => {
  const article = document.createElement("div");
  article.innerHTML = '<a href="/projects">P</a><img src="/a.png"><a href="https://example.com/x">X</a>';
  expect(toPortableHtml(article, "https://site.example")).toBe(
    '<a href="https://site.example/projects">P</a><img src="https://site.example/a.png"><a href="https://example.com/x">X</a>',
  );
  expect(article.querySelector("a")).toHaveAttribute("href", "/projects");
});

describe("public Medium link", () => {
  it("returns a stored story and hides unsafe values", async () => {
    mockRead({ data: { medium_url: story }, error: null });
    expect(await getMediumUrl(15)).toBe(story);
    mockRead({ data: { medium_url: "javascript:alert(1)" }, error: null });
    expect(await getMediumUrl(15)).toBeNull();
  });

  it("is simply absent when the column has not been added yet", async () => {
    mockRead({ data: null, error: { code: "42703" } });
    expect(await getMediumUrl(15)).toBeNull();
  });
});

describe("Medium panel", () => {
  const writeText = vi.fn();
  const write = vi.fn();
  beforeEach(() => {
    writeText.mockReset().mockResolvedValue(undefined);
    write.mockReset().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText, write } });
    vi.stubGlobal("ClipboardItem", class { constructor(public items: Record<string, Blob>) {} });
  });

  it("copies the public article URL and opens the import page", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    render(<MediumPanel post={post} onSaved={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "複製網址並開啟 Medium" }));
    await waitFor(() => expect(open).toHaveBeenCalledWith(mediumImportUrl, "_blank", "noopener,noreferrer"));
    expect(writeText).toHaveBeenCalledWith(`${siteUrl}/blog/15`);
  });

  it("copies the article as formatted HTML", async () => {
    render(<MediumPanel post={post} onSaved={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "複製全文" }));
    await screen.findByText(/已複製全文/);
    expect(Object.keys(write.mock.calls[0][0][0].items)).toEqual(["text/html", "text/plain"]);
  });

  it("saves a story URL and clears it when emptied", async () => {
    const update = mockUpdate(null);
    const onSaved = vi.fn();
    render(<MediumPanel post={post} onSaved={onSaved} />);
    save(` ${story} `);
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(story));
    save("");
    await waitFor(() => expect(onSaved).toHaveBeenLastCalledWith(null));
    expect(update.mock.calls).toEqual([[{ medium_url: story }], [{ medium_url: null }]]);
  });

  it("rejects an editor URL before writing", () => {
    const update = mockUpdate(null);
    render(<MediumPanel post={post} onSaved={vi.fn()} />);
    save("https://medium.com/p/123abc/edit");
    expect(screen.getByRole("status")).toHaveTextContent("不是編輯頁網址");
    expect(update).not.toHaveBeenCalled();
  });

  it("names the migration when the column is missing", async () => {
    mockUpdate({ code: "PGRST204" });
    const onSaved = vi.fn();
    render(<MediumPanel post={post} onSaved={onSaved} />);
    save(story);
    expect(await screen.findByText(/supabase-posts-medium\.sql/)).toBeVisible();
    expect(onSaved).not.toHaveBeenCalled();
  });
});
