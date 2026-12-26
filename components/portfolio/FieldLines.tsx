import type { CSSProperties } from "react";
import Link from "next/link";
import { portfolioHref, type PortfolioLocale } from "@/lib/portfolio-locale";
import { projectForLocale } from "@/lib/project-presentation";
import type { ProjectDocument } from "@/lib/project-cms-types";
import { projectCollections } from "@/lib/project-collections";
import Icon from "./Icon";
import { ProjectThumb } from "./ProjectStage";

/** The five lines again, opened up: one row per field, one stop per project. */
export default function FieldLines({
  documents,
  locale,
}: {
  documents: ProjectDocument[];
  locale: PortfolioLocale;
}) {
  const language = locale === "zh-TW" ? "zh" : "en";
  return (
    <ol className="wk-lines">
      {projectCollections.map((collection, row) => {
        const stops = documents.filter((document) => document.collection === collection.id);
        return (
          <li key={collection.id} data-line={collection.id} data-reveal style={{ "--row": row } as CSSProperties}>
            <h3>
              <Link
                href={portfolioHref(`/projects#collection-${collection.id}`, locale)}
                data-category={collection.id}
              >
                {collection.label[language]} <Icon />
              </Link>
            </h3>
            <p>{collection.note[language]}</p>
            <ul style={{ "--stops": stops.length } as CSSProperties}>
              {stops.map((document, index) => {
                const project = projectForLocale(document, locale);
                return (
                  <li key={document.slug} style={{ "--i": index } as CSSProperties}>
                    <Link href={portfolioHref(`/projects/${document.slug}`, locale)}>
                      <span className="wk-lines-peek" aria-hidden="true">
                        <ProjectThumb project={project} locale={locale} sizes="220px" />
                      </span>
                      {project.title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}
