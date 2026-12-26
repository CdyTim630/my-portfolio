import type { CSSProperties } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { RememberEntry } from "@/components/entry-page";
import Navbar from "@/components/Navbar";
import HomeThemeSwitcher from "@/components/HomeThemeSwitcher";
import AwardSteps from "@/components/portfolio/AwardSteps";
import ContactPanel from "@/components/portfolio/ContactPanel";
import FieldLines from "@/components/portfolio/FieldLines";
import Icon from "@/components/portfolio/Icon";
import { projectAward } from "@/components/portfolio/ProjectRecognition";
import SiteFooter from "@/components/portfolio/SiteFooter";
import WorkCard, { type CardShape } from "@/components/portfolio/WorkCard";
import WorkMap from "@/components/portfolio/WorkMap";
import WorkMotion from "@/components/portfolio/WorkMotion";
import { getPublicProjectDocuments } from "@/lib/project-cms";
import type { ProjectDocument } from "@/lib/project-cms-types";
import { projectForLocale } from "@/lib/project-presentation";
import { getResumeUrl } from "@/lib/site-settings";
import { siteUrl } from "@/lib/seo";
import { getPortfolioLocale } from "@/lib/portfolio-locale-server";
import { portfolioHref } from "@/lib/portfolio-locale";
import { projectCollections } from "@/lib/project-collections";
import "@/components/portfolio/portfolio-page.css";

/** The game gets a picture of its own size; everything after it follows in its own order. */
const leadShapes: Record<string, CardShape> = { "one-more-time": "film" };
const leadSlugs = Object.keys(leadShapes);

function pickSelected(documents: ProjectDocument[]) {
  const awarded = documents
    .filter(({ slug }) => projectAward(slug))
    .sort((a, b) => projectAward(a.slug)!.rank - projectAward(b.slug)!.rank);
  const lead = leadSlugs.flatMap((slug) => documents.find((document) => document.slug === slug) ?? []);
  const rest = documents.filter(
    (document) => document.en.featured && !lead.includes(document) && !awarded.includes(document),
  );
  return { awarded, selected: [...lead, ...rest] };
}

const englishMetadata: Metadata = {
  title: "Engineering Portfolio",
  description:
    "Engineering work by Ding-Yuan Chen: data systems, backend APIs and applied AI, with personal contributions and source-backed case studies.",
  alternates: { canonical: "/portfolio" },
  openGraph: {
    title: "Ding-Yuan Chen — Engineering Portfolio",
    description: "Building reliable data systems and intelligent applications.",
    url: "/portfolio",
  },
};

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string | string[] }>;
}): Promise<Metadata> {
  const locale = await getPortfolioLocale(searchParams);
  return {
    ...englishMetadata,
    title: locale === "zh-TW" ? "工程作品集" : "Engineering Portfolio",
    description:
      locale === "zh-TW"
        ? "陳鼎元的作品集，收錄資料工程、後端開發、AI 應用與競賽專案，介紹開發過程、個人貢獻與技術取捨。"
        : englishMetadata.description,
    alternates: {
      canonical: portfolioHref("/portfolio", locale),
      languages: { en: "/portfolio?lang=en", "zh-TW": "/portfolio?lang=zh-TW" },
    },
    openGraph: {
      title:
        locale === "zh-TW"
          ? "陳鼎元 — 工程作品集"
          : "Ding-Yuan Chen — Engineering Portfolio",
      description:
        locale === "zh-TW"
          ? "資料工程、後端開發、AI 應用與競賽專案。"
          : "Building reliable data systems and intelligent applications.",
      url: portfolioHref("/portfolio", locale),
      locale: locale === "zh-TW" ? "zh_TW" : "en_US",
    },
  };
}
export default async function PortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string | string[] }>;
}) {
  const [resumeUrl, locale, documents] = await Promise.all([
    getResumeUrl(),
    getPortfolioLocale(searchParams),
    getPublicProjectDocuments(),
  ]);
  const zh = locale === "zh-TW";
  const t = (en: string, chinese: string) => (zh ? chinese : en);
  const { awarded, selected } = pickSelected(documents);
  const heroStats = [
    { value: documents.length, label: t("projects", "件作品"), href: "/projects" },
    ...(awarded.length
      ? [{ value: awarded.length, label: t("awards", "項競賽獲獎"), href: "/portfolio#recognition" }]
      : []),
    { value: projectCollections.length, label: t("fields", "個領域"), href: "/portfolio#collections" },
  ];
  // A film has a row of its own, the rest go in pairs.
  const rows = Math.ceil(
    selected.reduce((sum, { slug }) => sum + (leadShapes[slug] === "film" ? 1 : 0.5), 0),
  );
  const experiences = [
    {
      period: "2025.09 —",
      title: t("Calculus Teaching Assistant", "微積分課程助教"),
      context: t("NTU Information Management", "臺大資訊管理學系"),
    },
    {
      period: "2025.09 —",
      title: t("Student Association\u00a0· Information Team", "系學會資訊部"),
      context: t("Website development & maintenance", "系上網站開發與維護"),
    },
    {
      period: "2025.08",
      title: t("Orientation Camp Deputy Coordinator", "迎新宿營副總召"),
      context: t("3 days · Around 100 participants", "三天兩夜・約 100 人"),
    },
  ];
  return (
    <HomeThemeSwitcher locale={locale}>
      <Navbar locale={locale} />
      <main id="main-content" className="pf">
        <RememberEntry page="portfolio" />
        <WorkMotion />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Person",
              name: "Ding-Yuan Chen",
              alternateName: "陳鼎元",
              url: siteUrl,
              image: `${siteUrl}/Personal_photo.jpg`,
              sameAs: [
                "https://github.com/CdyTim630",
                "https://www.linkedin.com/in/cdytim",
              ],
              affiliation: {
                "@type": "CollegeOrUniversity",
                name: "National Taiwan University",
              },
            }).replace(/</g, "\\u003c"),
          }}
        />

        <section className="pf-hero wk-shell" aria-labelledby="hero-title">
          <div className="pf-intro">
            <p className="wk-kicker">{t("Open to internships", "尋找工程實習機會")}</p>
            <h1 id="hero-title">
              {t("Curious mind.", "研究問題，")}{" "}
              <span>{t("Hands-on builder.", "動手實作。")}</span>
            </h1>
            <p className="pf-lead">
              {t(
                "Building useful software with data, backend systems and applied AI.",
                "用資料、後端開發與 AI，把想法做成好用的作品。",
              )}
            </p>
            <div className="pf-actions">
              <Link className="wk-button wk-button-solid" href={portfolioHref("/projects", locale)}>
                {t("View projects", "查看作品")} <Icon />
              </Link>
              <a
                className="wk-button wk-button-line"
                href={resumeUrl}
                target="_blank"
                rel="noreferrer"
              >
                {t("Download resume", "查看履歷")}
              </a>
            </div>
            <ul className="pf-stats" aria-label={t("At a glance", "作品概覽")}>
              {heroStats.map((stat) => (
                <li key={stat.href}>
                  <Link href={portfolioHref(stat.href, locale)}>
                    <strong>{stat.value}</strong> {stat.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <WorkMap documents={documents} locale={locale} />
        </section>

        <section className="pf-section wk-shell" id="projects" aria-labelledby="projects-title">
          <header className="wk-head">
            <h2 id="projects-title">{t("Selected work", "精選專案")}</h2>
            <Link className="wk-text-link" href={portfolioHref("/projects", locale)}>
              {t("All projects", "所有作品")} <Icon />
            </Link>
          </header>
          {awarded.length > 0 && <AwardSteps documents={awarded} locale={locale} />}
          <div className="pf-cards wk-pairs" style={{ "--rows": rows } as CSSProperties}>
            <i className="pf-track" data-draw aria-hidden="true"><b /><u /></i>
            {Array.from({ length: rows }, (_, row) => (
              <i className="pf-stop" data-rise style={{ gridRow: `${row + 1} / ${row + 2}` }} key={row} aria-hidden="true" />
            ))}
            {selected.map((document) => (
              <WorkCard
                key={document.slug}
                project={projectForLocale(document, locale)}
                collection={document.collection}
                locale={locale}
                shape={leadShapes[document.slug]}
                archived={document.archived}
                counted={document.en.featured}
              />
            ))}
          </div>
        </section>

        <section className="pf-section wk-shell" id="collections" aria-labelledby="collections-title">
          <header className="wk-head">
            <h2 id="collections-title">{t("Explore by field", "依領域探索")}</h2>
            <Link className="wk-text-link" href={portfolioHref("/projects#more-work", locale)}>
              {t("Explore all", "查看全部")} <Icon />
            </Link>
          </header>
          <FieldLines documents={documents} locale={locale} />
        </section>

        <section className="pf-section wk-shell pf-about" id="about" aria-labelledby="about-title">
          <div>
            <h2 id="about-title">{t("Beyond the projects", "關於我")}</h2>
            <p>
              {t(
                "I study Information Management at NTU and build with data, backend systems and AI. Along the way, I teach, organize and learn with others.",
                "除了專案開發，我也擔任微積分助教、參與系學會網站維護，並協助籌辦迎新宿營。",
              )}
            </p>
            <div className="pf-about-links">
              <a className="wk-text-link" href={resumeUrl} target="_blank" rel="noreferrer">
                {t("My resume", "完整履歷")} <Icon name="external" />
              </a>
              <Link className="wk-text-link" href="/blog">
                {t("My notes", "生活與筆記")} <Icon />
              </Link>
            </div>
          </div>
          <ul className="pf-roles" aria-label={t("Experience", "經歷")}>
            {experiences.map((experience) => (
              <li key={experience.title} data-reveal>
                <span>{experience.period}</span>
                <div>
                  <h3>{experience.title}</h3>
                  <p>{experience.context}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <ContactPanel resumeUrl={resumeUrl} locale={locale} />
      </main>
      <SiteFooter locale={locale} compact />
    </HomeThemeSwitcher>
  );
}
