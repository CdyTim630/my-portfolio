import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import HomeThemeSwitcher from "@/components/HomeThemeSwitcher";
import SiteFooter from "@/components/portfolio/SiteFooter";
import Icon from "@/components/portfolio/Icon";
import WorkCard, { type CardShape } from "@/components/portfolio/WorkCard";
import WorkMotion from "@/components/portfolio/WorkMotion";
import ProjectFilter from "@/components/portfolio/ProjectFilter";
import ProjectArchive from "@/components/portfolio/ProjectArchive";
import { getPublicProjectDocuments } from "@/lib/project-cms";
import { projectForLocale } from "@/lib/project-presentation";
import { portfolioHref } from "@/lib/portfolio-locale";
import { getPortfolioLocale } from "@/lib/portfolio-locale-server";
import "@/components/portfolio/projects-page.css";

/** The award winners open the page; the rest keep their own order. */
const leadShapes: Record<string, CardShape> = { sigmile: "wide", employa: "tall" };
const leadSlugs = Object.keys(leadShapes);

type Props = {
  searchParams: Promise<{
    lang?: string | string[];
    open?: string | string[];
  }>;
};

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const locale = await getPortfolioLocale(searchParams);
  const zh = locale === "zh-TW";
  const description = zh
    ? "陳鼎元的專案作品，涵蓋後端開發、資料分析與 AI 應用，介紹系統架構、開發過程與個人貢獻。"
    : "Engineering case studies by Ding-Yuan Chen: backend APIs, data systems and applied AI, with architecture, personal contributions and source evidence.";
  return {
    title: zh ? "專案作品" : "Projects",
    description,
    alternates: {
      canonical: portfolioHref("/projects", locale),
      languages: {
        en: portfolioHref("/projects", "en"),
        "zh-TW": portfolioHref("/projects", "zh-TW"),
      },
    },
    openGraph: {
      title: zh ? "專案作品 — 陳鼎元" : "Projects — Ding-Yuan Chen",
      description,
      url: portfolioHref("/projects", locale),
      locale: zh ? "zh_TW" : "en_US",
    },
  };
}
export const revalidate = 300;
export default async function ProjectsPage({ searchParams }: Props) {
  const [locale, params, documents] = await Promise.all([
    getPortfolioLocale(searchParams),
    searchParams,
    getPublicProjectDocuments(),
  ]);
  const zh = locale === "zh-TW";
  const listed = documents.filter((document) => document.listed);
  const selected = [
    ...leadSlugs.flatMap((slug) => listed.find((document) => document.slug === slug) ?? []),
    ...listed.filter((document) => !leadSlugs.includes(document.slug)),
  ];
  const archived = documents.filter((document) => document.archived);
  const all = [...selected, ...archived.filter((document) => !document.listed)];
  return (
    <HomeThemeSwitcher locale={locale}>
      <Navbar locale={locale} />
      <main id="main-content" className="pj">
        <WorkMotion />
        <header className="pj-header wk-shell">
          <div>
            <h1>{zh ? "專案作品" : "Projects"}</h1>
            <p>
              {zh
                ? "收錄課程專題、競賽作品與個人開發專案。"
                : "Selected projects, experiments and collaborations."}
            </p>
          </div>
          <nav aria-label={zh ? "作品分類" : "Project collections"}>
            <a href="#more-work">
              {zh ? "依領域瀏覽全部作品" : "All projects by field"} <Icon />
            </a>
          </nav>
        </header>
        <div id="case-studies" className="pj-selected wk-shell">
          <ProjectFilter
            locale={locale}
            entries={selected.map((document) => {
              const project = projectForLocale(document, locale);
              return {
                slug: project.slug,
                category: project.category,
                card: (
                  <WorkCard
                    project={project}
                    collection={document.collection}
                    locale={locale}
                    shape={leadShapes[project.slug]}
                    headingLevel={2}
                  />
                ),
              };
            })}
          />
        </div>
        <ProjectArchive
          locale={locale}
          documents={all}
          openProjectId={archived.find((document) => document.slug === params.open)?.slug}
        />
        <div className="pj-closing wk-shell">
          <p>{zh ? "有合作想法？" : "Have a project in mind?"}</p>
          <Link href={portfolioHref("/portfolio#contact", locale)} className="wk-button wk-button-solid">
            {zh ? "聯絡我" : "Get in touch"} <Icon />
          </Link>
        </div>
      </main>
      <SiteFooter locale={locale} />
    </HomeThemeSwitcher>
  );
}
