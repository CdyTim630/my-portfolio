import { Fragment } from "react";
import type { Metadata } from "next";
import CaseTocSpy from "@/components/portfolio/CaseTocSpy";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import HomeThemeSwitcher from "@/components/HomeThemeSwitcher";
import SiteFooter from "@/components/portfolio/SiteFooter";
import ArchitectureDiagram from "@/components/portfolio/ArchitectureDiagram";
import Icon from "@/components/portfolio/Icon";
import ProjectStage, {
  hasAppScreens,
  hasSectionScreen,
  isCoverArt,
  ProjectThumb,
  SectionScreen,
  stageNote,
} from "@/components/portfolio/ProjectStage";
import { projectAward } from "@/components/portfolio/ProjectRecognition";
import { cardKicker } from "@/components/portfolio/WorkCard";
import WorkMotion from "@/components/portfolio/WorkMotion";
import { getPublicProjectDocuments } from "@/lib/project-cms";
import { seedProjectDocuments } from "@/lib/project-cms-seeds";
import { projectForLocale } from "@/lib/project-presentation";
import type { Project } from "@/lib/projects";
import { siteUrl } from "@/lib/seo";
import { categoryLabel, portfolioHref } from "@/lib/portfolio-locale";
import { getPortfolioLocale } from "@/lib/portfolio-locale-server";
import "@/components/portfolio/case-page.css";
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string | string[] }>;
};
export function generateStaticParams() {
  return seedProjectDocuments.map((project) => ({ slug: project.slug }));
}
export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const [locale, documents, { slug }] = await Promise.all([
    getPortfolioLocale(searchParams),
    getPublicProjectDocuments(),
    params,
  ]);
  const sourceProject = documents.find((document) => document.slug === slug);
  if (!sourceProject)
    return { title: locale === "zh-TW" ? "找不到此專案" : "Project not found" };
  const project = projectForLocale(sourceProject, locale);
  return {
    title: project.title,
    description: project.summary,
    alternates: {
      canonical: portfolioHref(`/projects/${project.slug}`, locale),
      languages: {
        en: portfolioHref(`/projects/${project.slug}`, "en"),
        "zh-TW": portfolioHref(`/projects/${project.slug}`, "zh-TW"),
      },
    },
    openGraph: {
      title: `${project.title} — ${locale === "zh-TW" ? "專案作品" : "Engineering project"}`,
      description: project.summary,
      url: portfolioHref(`/projects/${project.slug}`, locale),
      locale: locale === "zh-TW" ? "zh_TW" : "en_US",
      type: "article",
    },
  };
}
export const revalidate = 300;

const leadSlugs = ["sigmile", "employa", "one-more-time"];
/** Reflections and limits: the point on the left, what follows from it beside it. */
const splitSections = new Set(["problem-and-constraints", "engineering-decisions", "lessons-learned"]);

function sectionLayout(slug: string, section: Project["sections"][number]) {
  if (hasSectionScreen(slug, section.id)) return "screen";
  if (section.bullets && (section.id === "features" || section.id === "topics")) return "stops";
  if (section.id === "results-and-evidence") return "band";
  if (splitSections.has(section.id) && section.paragraphs.length === 2 && !section.bullets && !section.code)
    return "split";
}
export default async function ProjectPage({ params, searchParams }: Props) {
  const [locale, documents, { slug }] = await Promise.all([
    getPortfolioLocale(searchParams),
    getPublicProjectDocuments(),
    params,
  ]);
  const sourceProject = documents.find((document) => document.slug === slug);
  if (!sourceProject) notFound();
  const zh = locale === "zh-TW";
  const project = projectForLocale(sourceProject, locale);
  const separateArchitecture =
    project.architecture.length > 0 &&
    !project.sections.some((section) => section.id === "architecture");
  const report = project.evidence.find(
    (item) =>
      /\.pdf(?:[?#]|$)/i.test(item.url) && /report|報告/i.test(item.label),
  );
  // From one of the strongest to the next, then on through the others.
  const ordered = [
    ...leadSlugs.flatMap((lead) => documents.find((item) => item.slug === lead) ?? []),
    ...documents.filter((item) => !leadSlugs.includes(item.slug)),
  ];
  const nextDocument =
    ordered[(ordered.findIndex((item) => item.slug === project.slug) + 1) % ordered.length];
  const next = projectForLocale(nextDocument, locale);
  // One more picture halfway down the text: the first that is not already on top.
  const inset = project.images[hasAppScreens(project.slug) ? 0 : 1];
  const insetAfter = project.sections.findIndex(({ id }) => id === "data-flow");
  const focus = project.category
    .map((category) => categoryLabel(category, locale))
    .concat(project.year > 0 ? String(project.year) : [])
    .join(zh ? "・" : " · ");
  const awardPhoto = projectAward(project.slug)?.photo;
  const note = stageNote(project.slug, locale);
  const sectionHref = (id: string) =>
    portfolioHref(`/projects/${project.slug}#${id}`, locale);
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: `${project.title}: ${zh ? "專案作品" : "engineering project"}`,
    description: project.summary,
    author: { "@type": "Person", name: "Ding-Yuan Chen", url: siteUrl },
    mainEntityOfPage: `${siteUrl}${portfolioHref(`/projects/${project.slug}`, locale)}`,
    about: {
      "@type": "SoftwareSourceCode",
      name: project.title,
      codeRepository: project.repository,
    },
    inLanguage: locale,
  };
  // Key art already fills the opening, so there it waits below the text.
  const pictures = project.images.length > 0 && (
    <details className="case-gallery-disclosure wk-shell">
      <summary>
        <span className="cs-gallery-strip" aria-hidden="true">
          {project.images.slice(0, 3).map((image) => (
            <Image
              key={image.src}
              src={image.src}
              alt=""
              width={240}
              height={160}
              unoptimized={!image.src.startsWith("/")}
            />
          ))}
        </span>
        {isCoverArt(project.slug)
          ? zh
            ? "查看完整主視覺"
            : "View the full key art"
          : zh
            ? `查看實際畫面（${project.images.length}）`
            : `View project screenshots (${project.images.length})`}
      </summary>
      <div className="cs-gallery">
        {project.images.map((image) => (
          <figure key={image.src}>
            <Image
              src={image.src}
              alt={image.alt}
              width={1280}
              height={800}
              sizes="(max-width: 1160px) 100vw, 1100px"
              unoptimized={!image.src.startsWith("/")}
            />
            <figcaption>{image.caption}</figcaption>
          </figure>
        ))}
      </div>
    </details>
  );
  return (
    <HomeThemeSwitcher locale={locale}>
      <Navbar locale={locale} />
      <main id="main-content" className="cs" data-line={sourceProject.collection}>
        <WorkMotion />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
        />
        <header className="cs-head wk-shell">
          <div className="cs-intro">
            <Link className="back-link" href={portfolioHref("/projects", locale)}>
              <Icon /> {zh ? "所有作品" : "All projects"}
            </Link>
            <p className="wk-kicker">{cardKicker(project, locale)}</p>
            <h1>{project.title}</h1>
            <p className="cs-summary">{project.summary}</p>
            <div className="cs-actions">
              {report && (
                <a className="wk-button wk-button-solid" href={report.url} target="_blank" rel="noreferrer">
                  {zh ? "閱讀完整報告" : "Read full report"} <Icon name="external" />
                </a>
              )}
              {project.repository && (
                <a
                  className={`wk-button ${report ? "wk-button-line" : "wk-button-solid"}`}
                  href={project.repository}
                  target="_blank"
                  rel="noreferrer"
                >
                  {zh ? "查看原始碼" : "View source"} <Icon name="external" />
                </a>
              )}
              {project.demo && (
                <a
                  className={`wk-button ${report || project.repository ? "wk-button-line" : "wk-button-solid"}`}
                  href={project.demo}
                  target="_blank"
                  rel="noreferrer"
                >
                  {zh ? "線上展示" : "Live demo"} <Icon name="external" />
                </a>
              )}
            </div>
          </div>
          <figure className="cs-visual">
            <div className="cs-stage" data-dark={project.slug === "sigmile" ? "" : undefined}>
              <ProjectStage project={project} locale={locale} eager sizes="(max-width: 960px) 100vw, 900px" />
            </div>
            {note && <figcaption>{note}</figcaption>}
          </figure>
        </header>
        <div className="cs-facts wk-shell">
          {project.contribution && (
            <div className="cs-contribution">
              <h2>{zh ? "個人貢獻" : "My contribution"}</h2>
              <p>{project.contribution}</p>
            </div>
          )}
          <dl>
            {project.role && project.role !== project.contribution && (
              <div>
                <dt>{zh ? "我的角色" : "Role"}</dt>
                <dd>{project.role}</dd>
              </div>
            )}
            {project.team && (
              <div>
                <dt>{zh ? "團隊" : "Collaboration"}</dt>
                <dd>{project.team}</dd>
              </div>
            )}
            {focus && (
              <div>
                <dt>{zh ? "領域" : "Focus"}</dt>
                <dd>{focus}</dd>
              </div>
            )}
            {project.stack.length > 0 && (
              <div>
                <dt>{zh ? "使用技術" : "Stack"}</dt>
                <dd>
                  <ul className="wk-tags">
                    {project.stack.map((tech) => (
                      <li key={tech}>{tech}</li>
                    ))}
                  </ul>
                </dd>
              </div>
            )}
          </dl>
        </div>
        {!isCoverArt(project.slug) && pictures}
        {project.video && (
          <figure className="cs-video wk-shell">
            <video
              controls
              preload="metadata"
              poster={project.video.poster}
              aria-label={`${project.title} ${zh ? "展示影片" : "demo recording"}`}
            >
              <source src={project.video.src} />
              <a href={project.video.src}>
                {zh ? "開啟展示影片" : "Open the demo recording"}
              </a>
            </video>
            <figcaption>{project.video.caption}</figcaption>
            {project.video.transcript && (
              <details>
                <summary>
                  {zh ? "閱讀影片文字稿" : "Read the demo transcript"}
                </summary>
                <p>{project.video.transcript}</p>
              </details>
            )}
          </figure>
        )}
        <div className="cs-layout wk-shell">
          <aside className="case-toc">
            <CaseTocSpy />
            <nav aria-label={zh ? "專案目錄" : "Project contents"}>
              {project.sections.map((section) => (
                <a key={section.id} href={sectionHref(section.id)}>
                  {section.title}
                </a>
              ))}
              {separateArchitecture && (
                <a href={sectionHref("project-architecture")}>
                  {zh ? "專案架構" : "Project architecture"}
                </a>
              )}
              {project.evidence.length > 0 && (
                <a href={sectionHref("evidence")}>
                  {zh ? "原始碼與參考資料" : "Evidence & references"}
                </a>
              )}
            </nav>
          </aside>
          <article className="case-article">
            {project.sections.map((section, index) => (
              <Fragment key={section.id}>
                <section
                  id={section.id}
                  className="case-section"
                  data-layout={sectionLayout(project.slug, section)}
                >
                  <h2>{section.title}</h2>
                  {section.paragraphs.map((paragraph, i) => (
                    <Fragment key={i}>
                      <p>{paragraph}</p>
                      {i === 0 && (
                        <SectionScreen slug={project.slug} section={section.id} locale={locale} />
                      )}
                    </Fragment>
                  ))}
                  {section.id === "architecture" &&
                    project.architecture.length > 0 && (
                      <ArchitectureDiagram project={project} locale={locale} />
                    )}
                  {section.bullets && (
                    <ul>
                      {section.bullets.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )}
                  {section.code && (
                    <figure className="code-example">
                      <figcaption>
                        {section.code.caption || section.code.language}
                      </figcaption>
                      {/* Long lines scroll sideways, so the keyboard has to reach them. */}
                      <pre tabIndex={0}>
                        <code>{section.code.content}</code>
                      </pre>
                    </figure>
                  )}
                </section>
                {inset && index === insetAfter && (
                  <figure className="cs-inset" data-reveal>
                    <Image
                      src={inset.src}
                      alt={inset.alt}
                      width={1280}
                      height={800}
                      sizes="(max-width: 960px) 100vw, 760px"
                      unoptimized={!inset.src.startsWith("/")}
                    />
                    <figcaption>{inset.caption}</figcaption>
                  </figure>
                )}
              </Fragment>
            ))}
            {separateArchitecture && (
              <section id="project-architecture" className="case-section">
                <h2>{zh ? "專案架構" : "Project architecture"}</h2>
                <ArchitectureDiagram project={project} locale={locale} />
              </section>
            )}
            {project.evidence.length > 0 && (
              <section id="evidence" className="case-section cs-evidence">
                <h2>{zh ? "原始碼與參考資料" : "Evidence & references"}</h2>
                <p>
                  {zh
                    ? "以下連結包含專案原始碼、報告與開發紀錄，可進一步了解技術細節及我的貢獻。"
                    : "These links support the technical details above. Team implementation and my contribution are described separately."}
                </p>
                <ul>
                  {project.evidence.map((source) => (
                    <li key={source.url}>
                      <a href={source.url} target="_blank" rel="noreferrer">
                        {source.label}
                        <Icon name="external" />
                      </a>
                      <p>{source.detail}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {awardPhoto && (
              <figure className="cs-inset" data-reveal>
                <Image
                  src={awardPhoto.src}
                  alt={awardPhoto.alt[zh ? "zh" : "en"]}
                  width={awardPhoto.width}
                  height={awardPhoto.height}
                  sizes="(max-width: 960px) 100vw, 860px"
                />
                <figcaption>{awardPhoto.caption[zh ? "zh" : "en"]}</figcaption>
              </figure>
            )}
          </article>
        </div>
        {isCoverArt(project.slug) && pictures}
        {documents.length > 1 && (
          <div className="cs-next wk-shell" data-line={nextDocument.collection} data-reveal>
            <Link href={portfolioHref(`/projects/${next.slug}`, locale)}>
              <span className="cs-next-picture">
                <ProjectThumb project={next} locale={locale} sizes="360px" />
              </span>
              <span>
                <small>{zh ? "下一個專案" : "Next project"}</small>
                <strong>{next.title}</strong>
              </span>
              <Icon />
            </Link>
          </div>
        )}
      </main>
      <SiteFooter locale={locale} />
    </HomeThemeSwitcher>
  );
}
