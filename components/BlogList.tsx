"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Icon from "@/components/portfolio/Icon";
import PostRows from "@/components/blog/PostRows";
import type { PostEntry } from "@/components/blog/article";

interface BlogListProps {
  entries: PostEntry[];
  categories: string[];
}

const unchanging = () => () => {};

/** Keeps the choice in the address, so Back returns to it and it can be shared. */
function remember(category: string | null, search: string) {
  const url = new URL(window.location.href);
  for (const [key, value] of [["category", category], ["q", search.trim()]] as const)
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  try {
    window.history.replaceState(null, "", url);
  } catch {
    // Browsers limit how often this may happen; the next keystroke catches up.
  }
}

export default function BlogList({ entries, categories }: BlogListProps) {
  const address = useSyncExternalStore(unchanging, () => window.location.search, () => "");
  // Until the reader chooses something, the address decides.
  const [choice, setChoice] = useState<{ category: string | null; search: string } | null>(null);
  const linked = new URLSearchParams(address);
  const linkedCategory = linked.get("category");
  const { category, search } = choice ?? {
    category: entries.some((entry) => entry.category === linkedCategory) ? linkedCategory : null,
    search: linked.get("q") ?? "",
  };
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const query = search.trim();

  function choose(category: string | null, search: string) {
    setChoice({ category, search });
    remember(category, search);
  }

  // A row settles as soon as any of it shows, so none can rest beside its stop unaligned.
  useEffect(() => {
    const seen = new IntersectionObserver((shown) =>
      shown.forEach(({ isIntersecting, target }) => {
        if (isIntersecting) target.setAttribute("data-in", "");
      }),
    );
    rootRef.current!.querySelectorAll("[data-reveal]").forEach((row) => seen.observe(row));
    return () => seen.disconnect();
  }, [entries]);

  const count = (name: string) => entries.filter((entry) => entry.category === name).length;
  const matches = (entry: PostEntry) =>
    (category === null || entry.category === category) &&
    [entry.title, entry.summary, entry.category ?? "", entry.text].some((text) =>
      text.toLowerCase().includes(query.toLowerCase()),
    );
  const shown = entries.filter(matches).map((entry) => entry.id);
  const found = shown.length;
  const stops = shown.join();

  // The route only measures itself when the page changes size, which a short list does
  // not do. A new entry stop (its key) makes it look again, once a scroll event wakes it.
  useEffect(() => {
    window.dispatchEvent(new Event("scroll"));
  }, [stops]);
  // A category without articles would only lead to an empty page.
  const filters = [
    { name: null, label: "全部", total: entries.length, color: undefined },
    ...categories
      .map((name) => ({
        name,
        label: name,
        total: count(name),
        color: entries.find((entry) => entry.category === name)?.color,
      }))
      .filter(({ total }) => total > 0),
  ];

  return (
    <div ref={rootRef} lang="zh-Hant-TW">
      <div className="bl-controls">
        <div className="bl-filters" role="group" aria-label="文章分類">
          {filters.map(({ name, label, total, color }) => (
            <button
              key={label}
              type="button"
              data-topic={color}
              aria-pressed={category === name}
              onClick={() => choose(name, search)}
            >
              {label}
              <span>{total}</span>
            </button>
          ))}
        </div>
        <label className="bl-search">
          <span className="sr-only">搜尋文章</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm9 2-4-4" />
          </svg>
          <input
            ref={searchRef}
            type="search"
            value={search}
            onChange={(event) => choose(category, event.target.value)}
            placeholder="搜尋文章"
          />
          {query && <span aria-hidden="true">{found} 篇</span>}
        </label>
      </div>
      <p className="sr-only" role="status">
        {category || query ? `找到 ${found} 篇文章` : ""}
      </p>

      <div className="bl-route" data-filtered={category || query ? "" : undefined}>
        <i key={stops} className="rh-anchor bl-enter" data-stop="" aria-hidden="true" />
        <PostRows entries={entries} isHidden={(entry) => !matches(entry)} query={query} />
        {found === 0 && (
          <div className="bl-none">
            <i className="rh-anchor rh-stop" data-stop="" data-side="left" aria-hidden="true" />
            <p>
              {entries.length === 0
                ? "還沒有文章，敬請期待！"
                : query
                  ? `${category ? `在「${category}」裡` : ""}找不到和「${query}」有關的文章。`
                  : "此分類尚無文章。"}
            </p>
            {entries.length > 0 && (
              <button
                type="button"
                className="rh-button rh-button-line"
                onClick={() => {
                  choose(null, "");
                  // This button is about to go, so the focus moves on first.
                  searchRef.current?.focus();
                }}
              >
                顯示全部文章
              </button>
            )}
          </div>
        )}
        {found > 0 && (
          <div className="bl-last">
            <i className="rh-anchor rh-stop" data-stop="" data-side="left" aria-hidden="true" />
            <p>文章之外，也可以看看我做過的專案。</p>
            <Link href="/portfolio" className="rh-text-link">
              前往作品集 <Icon />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
