import type { CSSProperties } from "react";
import Link from "next/link";
import { portfolioHref, type PortfolioLocale } from "@/lib/portfolio-locale";
import { projectForLocale } from "@/lib/project-presentation";
import type { ProjectDocument } from "@/lib/project-cms-types";
import type { ProjectCollectionId } from "@/lib/project-collections";
import { buildRoute, type Point } from "@/lib/route-path";
import { projectAward } from "./ProjectRecognition";
import { ProjectThumb, StopList } from "./ProjectStage";

/** A picture on its line: centre and width in map units, and the crop's shape. */
type Station = { slug: string; x: number; y: number; w: number; ratio: number };
/** A line leaves the bundle once, level with its stations, and ends at the last one. */
type MapLine = { id: ProjectCollectionId; lane: number; y: number; end: number };
type Plan = { width: number; height: number; radius: number; pitch: number; lines: MapLine[]; stations: Station[] };

const wide: Plan = {
  width: 720,
  height: 600,
  radius: 26,
  pitch: 12,
  lines: [
    { id: "data", lane: 14, y: 126, end: 100 },
    { id: "products", lane: 26, y: 330, end: 360 },
    { id: "play", lane: 38, y: 492, end: 560 },
  ],
  stations: [
    { slug: "sigmile", x: 198, y: 126, w: 236, ratio: 1.12 },
    { slug: "employa", x: 430, y: 330, w: 190, ratio: 0.95 },
    { slug: "god-chose-chicken", x: 168, y: 492, w: 152, ratio: 1.6 },
    { slug: "one-more-time", x: 612, y: 492, w: 180, ratio: 1.75 },
  ],
};
const small: Plan = {
  width: 350,
  height: 500,
  radius: 16,
  pitch: 9,
  lines: [
    { id: "data", lane: 4, y: 72, end: 80 },
    { id: "products", lane: 13, y: 246, end: 80 },
    { id: "play", lane: 22, y: 404, end: 240 },
  ],
  stations: [
    { slug: "sigmile", x: 114, y: 72, w: 150, ratio: 1.12 },
    { slug: "employa", x: 122, y: 246, w: 146, ratio: 0.95 },
    { slug: "god-chose-chicken", x: 112, y: 404, w: 122, ratio: 1.6 },
    { slug: "one-more-time", x: 272, y: 404, w: 134, ratio: 1.75 },
  ],
};

function linePath(plan: Plan, line: MapLine, index: number) {
  const exit = plan.height + (index - 2) * plan.pitch - 4;
  const points: Point[] = [
    { x: -1000, y: exit },
    { x: line.lane, y: exit },
    { x: line.lane, y: line.y },
    { x: line.end, y: line.y },
  ];
  return buildRoute(points, plan.radius).d;
}

/** The award winners, large, with two games after them: one line for each field. */
export default function WorkMap({
  documents,
  locale,
}: {
  documents: ProjectDocument[];
  locale: PortfolioLocale;
}) {
  const zh = locale === "zh-TW";
  const language = zh ? "zh" : "en";
  return (
    <nav className="wk-map" aria-label={zh ? "作品地圖" : "Map of projects"}>
      {[wide, small].map((plan) => (
        <svg
          key={plan.width}
          className={plan === wide ? "wk-map-wide" : "wk-map-small"}
          viewBox={`0 0 ${plan.width} ${plan.height}`}
          aria-hidden="true"
        >
          {plan.lines.map((line, index) => (
            <path key={line.id} data-line={line.id} d={linePath(plan, line, index)} pathLength={1} />
          ))}
        </svg>
      ))}
      <ul>
        {wide.stations.map((station, index) => {
          const document = documents.find(({ slug }) => slug === station.slug);
          const compact = small.stations.find(({ slug }) => slug === station.slug);
          if (!document || !compact) return null;
          const project = projectForLocale(document, locale);
          const award = projectAward(station.slug);
          return (
            <li
              key={station.slug}
              data-line={document.collection}
              data-award={award ? "" : undefined}
              style={
                {
                  "--i": index,
                  "--ratio": station.ratio,
                  ...place("", station, wide),
                  ...place("s", compact, small),
                } as CSSProperties
              }
            >
              <Link href={portfolioHref(`/projects/${station.slug}`, locale)}>
                {station.slug === "sigmile" ? (
                  <StopList />
                ) : (
                  <ProjectThumb project={project} locale={locale} sizes="480px" />
                )}
                <span className="wk-map-name">
                  {award && <em>{award.result[language]}</em>}
                  <strong>{project.title.split("｜")[0]}</strong>
                  {award && (
                    <span>
                      {zh
                        ? `${award.year} ${award.competition.zh}`
                        : `${award.competition.en} ${award.year}`}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function place(prefix: string, station: Station, plan: Plan) {
  return {
    [`--${prefix}x`]: `${(station.x / plan.width) * 100}%`,
    [`--${prefix}y`]: `${(station.y / plan.height) * 100}%`,
    [`--${prefix}w`]: `${(station.w / plan.width) * 100}%`,
  };
}
