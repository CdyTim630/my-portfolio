import type { CSSProperties } from "react";
import Image from "next/image";
import type { Project } from "@/lib/projects";
import type { PortfolioLocale } from "@/lib/portfolio-locale";
import ProjectArtwork from "./ProjectArtwork";
import "./stage.css";

type Screen = { src: string; alt: { en: string; zh: string }; width: number; height: number };
type StageProject = Pick<Project, "slug" | "title" | "images" | "visual">;

/** Real app screens. Sources and what was hidden: public/projects/captures/SOURCE.md. */
const appScreens: Record<string, { phones: Screen[]; laptop?: Screen; note: { en: string; zh: string } }> = {
  sigmile: {
    phones: [
      {
        src: "/projects/captures/sigmile-driver-today.webp",
        alt: {
          en: "SIGmile driver app, today’s deliveries: progress, current stop and next stop, with demo data",
          zh: "SIGmile 司機 App 的今日配送畫面：進度、目前站點與下一站，內容為展示資料",
        },
        width: 640,
        height: 1165,
      },
      {
        src: "/projects/captures/sigmile-driver-stops.webp",
        alt: {
          en: "SIGmile driver app, ordered stop list with delivery status, with demo data",
          zh: "SIGmile 司機 App 的停靠站清單與配送狀態，內容為展示資料",
        },
        width: 640,
        height: 1165,
      },
    ],
    note: { en: "Driver app running with demo data", zh: "司機 App 畫面，內容為展示資料" },
  },
  employa: {
    laptop: {
      src: "/projects/captures/employa-counselor.webp",
      alt: {
        en: "EmploYA counselor workspace: a student’s question, the reply box and an AI summary of the case",
        zh: "EmploYA 諮詢師工作台：學生提問、回覆欄與 AI 個案摘要",
      },
      width: 1280,
      height: 979,
    },
    phones: [
      {
        src: "/projects/captures/employa-swipe.webp",
        alt: {
          en: "EmploYA app, swiping through career cards to discover interests",
          zh: "EmploYA App，滑動職涯卡片探索興趣",
        },
        width: 640,
        height: 1165,
      },
    ],
    note: { en: "Screens from the team’s demo recording", zh: "畫面取自團隊的展示影片" },
  },
};

/** Pictures that are a scene of their own and fill the frame. */
const fullScenes = new Set(["one-more-time", "god-chose-chicken", "ntu-im-orientation-2025"]);

/** Which part of a screenshot says the most: centre in % of the picture, and zoom. */
type Crop = { src?: string; x: number; y: number; zoom: number };
const crops: Record<string, Crop> = {
  sigmile: { src: "/projects/captures/sigmile-driver-stops.webp", x: 50, y: 30, zoom: 1 },
  employa: { src: "/projects/captures/employa-swipe.webp", x: 51, y: 22, zoom: 1.5 },
  tomybaby: { x: 73, y: 45, zoom: 2 },
  "ntu-water-risk-map": { x: 68, y: 50, zoom: 2.4 },
  "algorithm-visualizer": { x: 60, y: 80, zoom: 1.9 },
  "ntu-grade-atlas": { x: 33, y: 21, zoom: 1.7 },
  "2048-browser-game": { x: 50, y: 48, zoom: 2.2 },
  "ntu-im-website": { x: 50, y: 42, zoom: 1.7 },
  "convenience-store-meal-optimizer": { src: "/projects/captures/meal-result.webp", x: 70, y: 33, zoom: 1.9 },
  "one-more-time": { x: 74, y: 50, zoom: 1 },
  "god-chose-chicken": { x: 40, y: 50, zoom: 1 },
  "ntu-im-orientation-2025": { x: 50, y: 60, zoom: 1.6 },
};

/** Key art made for a project, as opposed to pictures of it running. */
export function isCoverArt(slug: string) {
  return slug === "one-more-time" || slug === "god-chose-chicken";
}

/** The screen a section of the case study talks about. */
const sectionScreens: Record<string, Record<string, number>> = {
  sigmile: { "data-flow": 1, "technical-implementation": 0 },
  employa: { "data-flow": 0 },
};
export function SectionScreen({
  slug,
  section,
  locale,
}: {
  slug: string;
  section: string;
  locale: PortfolioLocale;
}) {
  const index = sectionScreens[slug]?.[section];
  const screen = index === undefined ? undefined : appScreens[slug]?.phones[index];
  if (!screen) return null;
  return (
    <div className="cs-screen" data-rise>
      <div className="wk-phone">
        <Image {...screen} alt={screen.alt[locale === "zh-TW" ? "zh" : "en"]} sizes="300px" />
      </div>
    </div>
  );
}
export function hasSectionScreen(slug: string, section: string) {
  return sectionScreens[slug]?.[section] !== undefined;
}

export function stageNote(slug: string, locale: PortfolioLocale) {
  return appScreens[slug]?.note[locale === "zh-TW" ? "zh" : "en"];
}
export function hasAppScreens(slug: string) {
  return slug in appScreens;
}

/** The picture covers its frame, then grows from the point that brings the centre into view. */
function cropStyle({ x, y, zoom }: Crop) {
  const origin = (centre: number) =>
    zoom > 1 ? Math.min(100, Math.max(0, (centre - 50 / zoom) / (1 - 1 / zoom))) : 50;
  return {
    "--at": `${x}% ${y}%`,
    "--from": `${origin(x).toFixed(1)}% ${origin(y).toFixed(1)}%`,
    "--zoom": zoom,
  } as CSSProperties;
}

/** A small crop of the project's most telling picture; a drawing when there is none. */
export function ProjectThumb({
  project,
  locale,
  sizes = "200px",
}: {
  project: StageProject;
  locale: PortfolioLocale;
  sizes?: string;
}) {
  const crop = crops[project.slug] ?? { x: 50, y: 0, zoom: 1 };
  const src = crop.src && (appScreens[project.slug] || project.images.some((image) => image.src === crop.src))
    ? crop.src
    : project.images[0]?.src;
  if (!src)
    return (
      <span className="wk-thumb wk-thumb-drawing">
        <Drawing project={project} locale={locale} />
      </span>
    );
  const phone = Boolean(appScreens[project.slug]);
  return (
    <span className="wk-thumb" style={cropStyle(crop)}>
      <Image
        src={src}
        alt=""
        width={phone ? 640 : 1440}
        height={phone ? 1165 : fullScenes.has(project.slug) ? 720 : 1000}
        sizes={sizes}
        unoptimized={!src.startsWith("/")}
      />
    </span>
  );
}

/** Three whole rows of the driver's stop list, on the streets they lead through. */
export function StopList() {
  return (
    <span className="wk-thumb wk-stops">
      <svg viewBox="0 0 236 211" aria-hidden="true">
        <path className="wk-plan-streets" d="M0 34H236M0 88H236M0 150H236M24 0V211M92 0V211M150 0V211M206 0V211" />
        <path className="wk-plan-route" d="M206 34H92V16H24V190H60" pathLength={1} />
        <circle className="wk-plan-drop" cx="92" cy="34" r="5.5" />
        <circle className="wk-plan-drop" cx="24" cy="88" r="5.5" />
        <circle className="wk-plan-drop" cx="24" cy="150" r="5.5" />
        <circle className="wk-plan-depot" cx="206" cy="34" r="8" />
      </svg>
      <span>
        <Image src={appScreens.sigmile.phones[1].src} alt="" width={640} height={1165} sizes="420px" />
      </span>
    </span>
  );
}

/** The project's own screens, in the device they run on. Fills its parent. */
export default function ProjectStage({
  project,
  locale,
  eager = false,
  sizes = "(max-width: 700px) 92vw, 640px",
}: {
  project: StageProject;
  locale: PortfolioLocale;
  eager?: boolean;
  sizes?: string;
}) {
  const language = locale === "zh-TW" ? "zh" : "en";
  const loading = eager ? "eager" : "lazy";
  const app = appScreens[project.slug];
  if (app)
    return (
      <div className="wk-stage" data-kind={app.laptop ? "laptop-phone" : "phones"}>
        {project.slug === "sigmile" && <RoutePlan />}
        {app.laptop && (
          <div className="wk-laptop">
            <div className="wk-laptop-screen">
              <Image {...app.laptop} alt={app.laptop.alt[language]} sizes={sizes} loading={loading} />
            </div>
          </div>
        )}
        {app.phones.map((screen) => (
          <div className="wk-phone" key={screen.src}>
            <Image {...screen} alt={screen.alt[language]} sizes="(max-width: 700px) 46vw, 280px" loading={loading} />
          </div>
        ))}
      </div>
    );

  const cover = project.images[0];
  if (!cover)
    return (
      <div className="wk-stage" data-kind="drawing">
        <Drawing project={project} locale={locale} />
      </div>
    );
  if (fullScenes.has(project.slug))
    return (
      <div className="wk-stage" data-kind="scene" data-slug={project.slug}>
        <Image src={cover.src} alt={cover.alt} width={1440} height={720} sizes={sizes} loading={loading} />
      </div>
    );
  return (
    <div className="wk-stage" data-kind="laptop" data-slug={project.slug}>
      <div className="wk-laptop">
        <div className="wk-laptop-screen">
          <Image
            src={cover.src}
            alt={cover.alt}
            width={1440}
            height={1000}
            sizes={sizes}
            loading={loading}
            unoptimized={!cover.src.startsWith("/")}
          />
        </div>
      </div>
    </div>
  );
}

function Drawing({ project, locale }: { project: StageProject; locale: PortfolioLocale }) {
  if (project.slug === "pdao-2026") return <GridPuzzle />;
  return (
    <ProjectArtwork slug={project.slug} visual={project.visual} title={project.title} locale={locale} />
  );
}

/** For contest problems: a path found through a blocked grid, as on the home page. */
function GridPuzzle() {
  const blocked = [
    [1, 3], [1, 4], [3, 4], [3, 5], [5, 3], [5, 2], [3, 1], [0, 2], [7, 2],
    [7, 3], [9, 0], [9, 1], [9, 4], [11, 2], [10, 4], [2, 1], [5, 0], [7, 5],
  ];
  return (
    <svg className="wk-grid" viewBox="0 0 600 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path
        className="wk-plan-streets"
        d="M0 50H600M0 100H600M0 150H600M0 200H600M0 250H600M50 0V300M100 0V300M150 0V300M200 0V300M250 0V300M300 0V300M350 0V300M400 0V300M450 0V300M500 0V300M550 0V300"
      />
      {blocked.map(([column, row]) => (
        <rect key={`${column}-${row}`} x={column * 50 + 5} y={row * 50 + 5} width={40} height={40} rx={8} />
      ))}
      <path className="wk-plan-route" d="M25 275H125V175H225V225H325V75H425V125H525V25H575" pathLength={1} />
      <circle className="wk-plan-drop" cx={25} cy={275} r={9} />
      <circle className="wk-plan-depot" cx={575} cy={25} r={11} />
    </svg>
  );
}

/** Delivery routes behind the driver app, as on the home page. */
function RoutePlan() {
  const depot = "M300 210";
  const routes = [
    `${depot}V120H140V50H60V150H140`,
    `${depot}H420V90H540V170H620`,
    `${depot}V330H180V390H80V270H180`,
    `${depot}V270H460V370H580V270H520`,
  ];
  const drops = [
    [140, 120], [60, 50], [60, 150], [420, 90], [540, 90], [540, 170],
    [180, 390], [80, 390], [80, 270], [460, 370], [580, 370], [580, 270],
    [140, 150], [620, 170], [180, 270], [520, 270],
  ];
  return (
    <svg className="wk-plan" viewBox="0 0 640 430" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path
        className="wk-plan-streets"
        d="M0 50H640M0 90H640M0 120H640M0 170H640M0 210H640M0 270H640M0 330H640M0 370H640M60 0V430M140 0V430M180 0V430M300 0V430M420 0V430M460 0V430M540 0V430M580 0V430"
      />
      {routes.map((d) => (
        <path key={d} className="wk-plan-route" d={d} pathLength={1} />
      ))}
      {drops.map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} className="wk-plan-drop" cx={cx} cy={cy} r={7} />
      ))}
      <circle className="wk-plan-depot" cx={300} cy={210} r={13} />
    </svg>
  );
}
