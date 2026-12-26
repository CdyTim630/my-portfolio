"use client";

import { useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { PortfolioLocale } from "@/lib/portfolio-locale";
import {
  projectCollections,
  type ProjectCollectionId,
} from "@/lib/project-collections";
import useUrlChoice from "./useUrlChoice";

type SearchEntry = {
  id: string;
  category: ProjectCollectionId;
  title: { en: string; zh: string };
  summary: { en: string; zh: string };
  tags: string[];
  card: ReactNode;
};
const categories = ["all", ...projectCollections.map(({ id }) => id)] as const;
const normalize = (value: string) => value.normalize("NFKC").toLowerCase();

export default function ArchiveSearch({
  entries,
  locale,
}: {
  entries: SearchEntry[];
  locale: PortfolioLocale;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useUrlChoice<ProjectCollectionId | "all">("field", categories, "all");
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const zh = locale === "zh-TW";
  const language = zh ? "zh" : "en";
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  function matches(entry: SearchEntry) {
    if (category !== "all" && entry.category !== category) return false;
    const searchable = normalize(
      [
        entry.title.en,
        entry.title.zh,
        entry.summary.en,
        entry.summary.zh,
        ...entry.tags,
      ].join(" "),
    );
    return terms.every((term) => searchable.includes(term));
  }
  const visible = entries.filter(matches);
  const total = visible.length;
  function clearSearch() {
    setQuery("");
    input.current?.focus();
  }

  return (
    <>
      <div className="pj-controls">
        <div
          className="pj-tabs"
          role="group"
          aria-label={zh ? "依分類瀏覽作品" : "Browse project categories"}
        >
          <button type="button" aria-pressed={category === "all"} onClick={() => setCategory("all")}>
            {zh ? "全部作品" : "All work"}
          </button>
          {projectCollections.map((collection) => (
            <button
              type="button"
              key={collection.id}
              data-line={collection.id}
              aria-pressed={category === collection.id}
              onClick={() => setCategory(collection.id)}
            >
              {collection.label[language]}
            </button>
          ))}
        </div>
        <div className="pj-search">
          <label className="sr-only" htmlFor={`${id}-search`}>
            {zh ? "搜尋更多作品" : "Search more projects"}
          </label>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="m16 16 4.5 4.5" />
          </svg>
          <input
            ref={input}
            id={`${id}-search`}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={zh ? "搜尋名稱、技術…" : "Search titles, technologies…"}
            aria-controls={`${id}-results`}
          />
          {query && (
            <button type="button" onClick={clearSearch}>
              {zh ? "清除" : "Clear"}
            </button>
          )}
        </div>
        <p className="pj-count" role="status" aria-atomic="true">
          {zh ? `${total} 項作品` : `${total} ${total === 1 ? "project" : "projects"}`}
        </p>
      </div>
      <div id={`${id}-results`}>
        {projectCollections.map((collection) => {
          const group = visible.filter((entry) => entry.category === collection.id);
          if (!group.length) return null;
          return (
            <section
              className="archive-collection"
              id={`collection-${collection.id}`}
              data-category={collection.id}
              data-line={collection.id}
              data-reveal
              key={collection.id}
              aria-labelledby={`${id}-${collection.id}`}
            >
              <header>
                <h3 id={`${id}-${collection.id}`}>{collection.label[language]}</h3>
                <p>{collection.note[language]}</p>
              </header>
              <ul>
                {group.map((entry, index) => (
                  <li key={entry.id} style={{ "--i": index } as CSSProperties}>
                    {entry.card}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        {!total && (
          <p className="pj-empty">
            {zh
              ? "這個分類裡沒有符合的作品，試試其他關鍵字或分類。"
              : "No matches in this collection. Try another keyword or category."}
          </p>
        )}
      </div>
    </>
  );
}
