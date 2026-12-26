import Link from "next/link";
import type { Project } from "@/lib/projects";
import { portfolioHref, type PortfolioLocale } from "@/lib/portfolio-locale";
import type { ProjectCollectionId } from "@/lib/project-collections";
import Icon from "./Icon";
import { projectAward } from "./ProjectRecognition";
import ProjectStage from "./ProjectStage";

/** "wide" and "tall" lead the page; "plain" is the size of everything after them. */
export type CardShape = "wide" | "tall" | "film" | "plain";

/** The award when there is one, otherwise what kind of project it was. */
export function cardKicker(project: Project, locale: PortfolioLocale) {
  const award = projectAward(project.slug);
  const language = locale === "zh-TW" ? "zh" : "en";
  if (!award) return project.status;
  return language === "zh"
    ? `${award.year} ${award.competition.zh}${award.result.zh}`
    : `${award.result.en}, ${award.competition.en} ${award.year}`;
}

export default function WorkCard({
  project,
  collection,
  summary,
  locale,
  shape = "plain",
  headingLevel = 3,
  archived = false,
  counted = true,
}: {
  project: Project;
  collection: ProjectCollectionId;
  summary?: string;
  locale: PortfolioLocale;
  shape?: CardShape;
  headingLevel?: 2 | 3;
  archived?: boolean;
  /** Extra picks outside the featured set are shown but not marked as featured. */
  counted?: boolean;
}) {
  const zh = locale === "zh-TW";
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const href = portfolioHref(`/projects/${project.slug}`, locale);
  const award = projectAward(project.slug);
  return (
    <article
      className={`wk-card${counted ? " work-card" : ""}`}
      data-shape={shape}
      data-line={collection}
      data-dark={project.slug === "sigmile" || shape === "film" ? "" : undefined}
      data-featured-project={archived ? project.slug : undefined}
      data-rise
    >
      <div className="wk-card-stage">
        <ProjectStage
          project={project}
          locale={locale}
          sizes={shape === "plain" ? "(max-width: 700px) 100vw, 560px" : "(max-width: 700px) 120vw, 900px"}
        />
      </div>
      <div className="wk-card-copy">
        <p className="wk-kicker" data-award={award?.rank}>{cardKicker(project, locale)}</p>
        <Heading className="work-card-title">
          <Link href={href}>{project.title}</Link>
        </Heading>
        <p className="wk-summary">{summary ?? project.summary}</p>
        <ul className="wk-tags" aria-label={zh ? "使用技術" : "Technologies"}>
          {project.stack.slice(0, shape === "plain" ? 3 : 4).map((tech) => (
            <li key={tech}>{tech}</li>
          ))}
        </ul>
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
          {project.demo && (
            <a href={project.demo} target="_blank" rel="noreferrer">
              {zh ? "線上展示" : "Demo"}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
