import Link from "next/link";
import { portfolioHref, type PortfolioLocale } from "@/lib/portfolio-locale";
import { projectForLocale } from "@/lib/project-presentation";
import type { ProjectDocument } from "@/lib/project-cms-types";
import Icon from "./Icon";
import { projectAward } from "./ProjectRecognition";
import ProjectStage from "./ProjectStage";

/** One line steps down from first place to second, and the winning apps stand on it. */
export default function AwardSteps({
  documents,
  locale,
}: {
  documents: ProjectDocument[];
  locale: PortfolioLocale;
}) {
  const zh = locale === "zh-TW";
  const language = zh ? "zh" : "en";
  return (
    <div className="aw" id="recognition">
      <div className="aw-line" data-rise="0.8" aria-hidden="true">
        <i />
        <svg width="40" height="76" viewBox="0 0 40 76">
          <path d="M0 3H3A17 17 0 0 1 20 20V56A17 17 0 0 0 37 73H40" />
        </svg>
        <i />
      </div>
      {documents.map((document) => {
        const award = projectAward(document.slug)!;
        const project = projectForLocale(document, locale);
        const href = portfolioHref(`/projects/${document.slug}`, locale);
        return (
          <article
            key={document.slug}
            className="aw-item work-card"
            data-line={document.collection}
            data-rank={award.rank}
            data-featured-project={document.archived ? document.slug : undefined}
            data-rise
          >
            <div className="aw-stage">
              <ProjectStage project={project} locale={locale} sizes="(max-width: 700px) 120vw, 800px" />
            </div>
            <div className="aw-copy">
              <p className="aw-result">{award.result[language]}</p>
              <p className="aw-competition">
                {zh
                  ? `${award.year} ${award.competition.zh}`
                  : `${award.competition.en} ${award.year}`}
                <span>{award.division[language]}</span>
              </p>
              <div className="aw-project">
                <h3 className="work-card-title">
                  <Link href={href}>{project.title}</Link>
                </h3>
                <p>{project.summary}</p>
                <div className="wk-card-links">
                  <Link href={href} className="wk-text-link">
                    {zh ? "閱讀專案" : "Read project"} <Icon />
                  </Link>
                  {project.repository && (
                    <a
                      href={project.repository}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${project.title} ${zh ? "的 GitHub 原始碼" : "source on GitHub"}`}
                    >
                      {zh ? "原始碼" : "Source"}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
