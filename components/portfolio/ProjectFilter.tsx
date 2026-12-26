"use client";
import type { ReactNode } from "react";
import type { ProjectCategory } from "@/lib/projects";
import { categoryLabel, type PortfolioLocale } from "@/lib/portfolio-locale";
import useUrlChoice from "./useUrlChoice";
const filters = [
  "All",
  "Backend",
  "Data",
  "AI",
  "Full-stack",
  "Frontend",
] as const;
export default function ProjectFilter({
  entries,
  locale = "en",
}: {
  locale?: PortfolioLocale;
  entries: { slug: string; category: ProjectCategory[]; card: ReactNode }[];
}) {
  const zh = locale === "zh-TW";
  const [filter, setFilter] = useUrlChoice("domain", filters, "All");
  const visible = entries.filter(
    (entry) => filter === "All" || entry.category.includes(filter),
  );
  return (
    <>
      <div className="pj-controls">
        <div
          className="pj-tabs"
          role="group"
          aria-label={zh ? "依領域篩選專案" : "Filter projects by domain"}
        >
          {filters.map((value) => (
            <button
              type="button"
              key={value}
              onClick={() => setFilter(value)}
              aria-pressed={filter === value}
            >
              {categoryLabel(value, locale)}
            </button>
          ))}
        </div>
        <p className="pj-count" role="status">
          {visible.length}{" "}
          {zh ? "個專案" : visible.length === 1 ? "project" : "projects"}
        </p>
      </div>
      {/* A new key lets the chosen set arrive as one, instead of jumping into place. */}
      <div className="pj-cards wk-pairs" key={filter} data-filtered={filter === "All" ? undefined : ""}>
        {visible.map((entry) => (
          <div key={entry.slug}>{entry.card}</div>
        ))}
      </div>
      {!visible.length && (
        <p className="pj-empty">
          {zh
            ? "目前沒有這個領域的專案。"
            : "No published projects in this domain yet."}
        </p>
      )}
    </>
  );
}
