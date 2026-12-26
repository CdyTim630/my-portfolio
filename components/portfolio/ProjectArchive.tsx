import Link from "next/link";
import { portfolioHref, type PortfolioLocale } from "@/lib/portfolio-locale";
import type { ProjectDocument } from "@/lib/project-cms-types";
import { projectArchiveEntry, projectForLocale, projectGalleryEntry } from "@/lib/project-presentation";
import ArchiveSearch from "./ArchiveSearch";
import Icon from "./Icon";
import { ProjectThumb } from "./ProjectStage";

/** The whole index, field by field: each project is a stop on its field's line. */
export default function ProjectArchive({
  documents,
  locale,
  openProjectId,
}: {
  documents: ProjectDocument[];
  locale: PortfolioLocale;
  openProjectId?: string;
}) {
  const zh = locale === "zh-TW";
  const language = zh ? "zh" : "en";
  return (
    <section className="pj-more wk-shell" id="more-work" aria-labelledby="archive-heading">
      <h2 id="archive-heading">{zh ? "依領域瀏覽全部作品" : "All projects by field"}</h2>
      <ArchiveSearch
        locale={locale}
        entries={documents.map((document) => {
          const project = projectArchiveEntry(document, locale);
          const { category, teaser } = projectGalleryEntry(document);
          const href = portfolioHref(`/projects/${project.id}`, locale);
          return {
            id: project.id,
            category,
            title: project.title,
            summary: project.summary,
            tags: project.stack,
            card: (
              <article
                className={document.archived ? "pj-item archive-card" : "pj-item"}
                id={project.id}
                data-project-id={project.id}
                data-category={category}
              >
                <div className="pj-thumb">
                  <ProjectThumb project={projectForLocale(document, locale)} locale={locale} sizes="260px" />
                </div>
                <div className="pj-row">
                  <h4>
                    <Link href={href}>{project.title[language]}</Link>
                  </h4>
                  <p className="gallery-teaser">{teaser[language]}</p>
                  <ul className="wk-tags" aria-label={zh ? "主要技術" : "Key technologies"}>
                    {project.stack.slice(0, 3).map((tag) => (
                      <li key={tag}>{tag}</li>
                    ))}
                  </ul>
                  <details open={project.id === openProjectId}>
                    <summary>{zh ? "專案詳情" : "Details"}</summary>
                    <div className="pj-detail">
                      <p className="pj-kind">{project.kind[language]}</p>
                      {project.summary[language].trim() !== teaser[language].trim() && (
                        <p className="archive-summary">{project.summary[language]}</p>
                      )}
                      <p className="archive-contribution">
                        <strong>{zh ? "我的貢獻" : "My contribution"}</strong>
                        {project.contribution[language]}
                      </p>
                      {project.stack.length > 3 && (
                        <p>
                          {zh ? "其他技術：" : "Also used: "}
                          {project.stack.slice(3).join(zh ? "、" : ", ")}
                        </p>
                      )}
                      <div className="pj-links">
                        <Link href={href} className="wk-text-link">
                          {zh ? "閱讀專案" : "Read project"} <Icon />
                        </Link>
                        {project.repository && (
                          <a href={project.repository} target="_blank" rel="noreferrer">
                            {zh ? "原始碼" : "Source"}
                          </a>
                        )}
                        {project.demo && (
                          <a href={project.demo} target="_blank" rel="noreferrer">
                            {zh ? "查看作品" : "Visit project"}
                          </a>
                        )}
                        {project.evidence && project.evidence !== project.demo && (
                          <a href={project.evidence} target="_blank" rel="noreferrer">
                            {zh ? "參考資料" : "Evidence"}
                          </a>
                        )}
                        {project.sourceLabel && <span>{project.sourceLabel[language]}</span>}
                      </div>
                    </div>
                  </details>
                </div>
              </article>
            ),
          };
        })}
      />
    </section>
  );
}
