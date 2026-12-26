import { Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import { RememberEntry } from "@/components/entry-page";
import ArticleArt from "@/components/blog/ArticleArt";
import { toEntry } from "@/components/blog/article";
import PersonalNavbar from "@/components/personal/PersonalNavbar";
import PersonalThemeSwitcher from "@/components/personal/PersonalThemeSwitcher";
import CopyEmail from "@/components/personal/CopyEmail";
import HomeMotion from "@/components/personal/HomeMotion";
import TypingHeadline from "@/components/TypingHeadline";
import SocialLinks from "@/components/personal/SocialLinks";
import Icon from "@/components/portfolio/Icon";
import { projectAward } from "@/components/portfolio/ProjectRecognition";
import { getPublicProjectDocuments } from "@/lib/project-cms";
import type { ProjectDocument } from "@/lib/project-cms-types";
import { getPublicContent, type PublicPost } from "@/lib/public-content";
import { calculateReadTime } from "@/lib/reading-time";
import { isResizable } from "@/lib/cms-images";
import { topicColorOf, type TopicColor } from "@/lib/topic-color";
import { getResumeUrl } from "@/lib/site-settings";
import "./home.css";

const roles = [
  "Full-stack Developer",
  "Web Tinkerer",
  "Coffee + Code",
];

/** Lights up word by word on scroll; the words that matter most turn blue. */
const statement =
  "I’m a B.B.A. student in Information Management at National Taiwan University, passionate about full-stack web development and coding.".split(" ");
const keywords = new Set(["Information", "Management", "full-stack", "web", "development"]);

const skills = ["Web Development", "System Administration", "Coding"];

const email = "b13705020@ntu.edu.tw";

type Screen = { src: string; alt: string; desktop?: boolean };

/** The strongest work, award winners first. Screens come from the real apps. */
const leadSlugs = ["sigmile", "employa", "one-more-time"];
const minorSlugs = ["god-chose-chicken", "pdao-2026"];
const appScreens: Record<string, [Screen, Screen]> = {
  sigmile: [
    {
      src: "/projects/captures/sigmile-driver-today.webp",
      alt: "SIGmile driver app, today’s deliveries: progress, current stop and next stop, with demo data",
    },
    {
      src: "/projects/captures/sigmile-driver-stops.webp",
      alt: "SIGmile driver app, ordered stop list with delivery status, with demo data",
    },
  ],
  employa: [
    {
      src: "/projects/captures/employa-counselor.webp",
      alt: "EmploYA counselor workspace: a student’s question, the reply box and an AI summary of the case",
      desktop: true,
    },
    {
      src: "/projects/captures/employa-swipe.webp",
      alt: "EmploYA app, swiping through career cards to discover interests",
    },
  ],
};

/** Hand-picked work first; featured projects fill any slot that is unpublished. */
function pickSpotlight(documents: ProjectDocument[]) {
  const find = (slugs: string[]) =>
    slugs.flatMap((slug) => documents.find((document) => document.slug === slug) ?? []);
  const lead = find(leadSlugs);
  const minor = find(minorSlugs);
  const rest = documents.filter(
    (document) => document.en.featured && ![...lead, ...minor].includes(document),
  );
  while (lead.length < leadSlugs.length && rest.length) lead.push(rest.shift()!);
  return { lead, minor };
}

export default async function PersonalHome() {
  const [content, resumeUrl, documents] = await Promise.all([
    getPublicContent(),
    getResumeUrl(),
    getPublicProjectDocuments(),
  ]);
  const { lead, minor } = pickSpotlight(documents);
  const colorOf = topicColorOf(content.categories);
  const latestPosts = content.posts.slice(0, 4);

  return (
    <PersonalThemeSwitcher>
      <main id="main-content" className="rh">
        <RememberEntry page="home" />
        <HomeMotion />
        <PersonalNavbar />

        <section className="rh-hero rh-shell" data-hero>
          <div className="rh-intro">
            <h1>
              Ding-Yuan <span className="animate-gradient-text">Chen</span>
            </h1>
            <p className="rh-roles">
              <TypingHeadline words={roles} />
            </p>
            <p className="rh-lead">
              Information Management student at NTU, building with data, backend
              systems and applied AI.
            </p>
            <div className="rh-actions">
              <Link href="/portfolio" className="rh-button rh-button-solid">
                View portfolio
                <Icon />
              </Link>
              <a
                href={resumeUrl}
                target="_blank"
                rel="noreferrer"
                className="rh-button rh-button-line"
              >
                Download CV
              </a>
              <SocialLinks />
            </div>
          </div>

          <div className="rh-portrait" data-hero-portrait>
            <svg className="rh-hero-route" data-hero-route aria-hidden="true">
              <path />
            </svg>
            <div className="rh-figure">
              <Image
                src="/portrait-cutout.webp"
                alt="Ding-Yuan Chen"
                width={556}
                height={819}
                preload
                fetchPriority="high"
                sizes="(max-width: 860px) 78vw, 420px"
              />
            </div>
            <AwardBadge slug="sigmile" documents={documents} />
            <AwardBadge slug="employa" documents={documents} />
          </div>
        </section>

        <section className="rh-about rh-shell" id="about" aria-labelledby="about-title">
          <i className="rh-anchor rh-anchor-entry" data-stop aria-hidden="true" />
          <Stop lead={64} />
          <h2 id="about-title">About me</h2>
          <p className="rh-statement" data-statement>
            {statement.map((word, index) => (
              <Fragment key={index}>
                <span
                  data-key={keywords.has(word) ? "" : undefined}
                  style={{ "--i": index } as React.CSSProperties}
                >
                  {word}
                </span>{" "}
              </Fragment>
            ))}
          </p>
          <div className="rh-about-more">
            <p>
              Currently TA for Calculus in the Department of Information
              Management. Meanwhile sharpening React + Next.js through hands-on
              projects and internships. Always up for building user-friendly
              applications together.
            </p>
            <ul className="rh-tags" aria-label="What I do">
              {skills.map((skill) => (
                <li key={skill}>{skill}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="rh-experience rh-shell" id="experience" aria-labelledby="experience-title">
          <h2 id="experience-title">Experience</h2>
          {content.experiences.length === 0 ? (
            <div className="rh-empty">
              <Stop />
              <p>
                {content.available
                  ? "Experience updates are coming soon."
                  : "Experience is temporarily unavailable. Please check back soon."}
              </p>
            </div>
          ) : (
            <ol>
              {content.experiences.map((experience) => {
                const { lead, more } = splitDescription(experience.description);
                const project = documents.find(
                  ({ slug, en }) =>
                    projectAward(slug) &&
                    `${experience.title} ${experience.company}`.includes(en.title),
                );
                return (
                  <li key={experience.id}>
                    <Stop />
                    <article data-reveal>
                      <p className="rh-period">{experience.period}</p>
                      <div>
                        <h3>{keepHyphens(experience.title)}</h3>
                        <p className="rh-company">{keepHyphens(experience.company)}</p>
                      </div>
                      <div className="rh-detail">
                        <p>{keepHyphens(lead)}</p>
                        {more.length > 0 && (
                          <details>
                            <summary>
                              <span>More</span>
                              <span>Less</span>
                              <span className="sr-only"> about {experience.title}</span>
                            </summary>
                            {more.map((line) => (
                              <p key={line}>{keepHyphens(line)}</p>
                            ))}
                          </details>
                        )}
                        {experience.skills.length > 0 && (
                          <ul className="rh-tags" aria-label="Skills">
                            {experience.skills.map((skill) => (
                              <li key={skill}>{skill}</li>
                            ))}
                          </ul>
                        )}
                        {project && (
                          <Link href={`/projects/${project.slug}`} className="rh-text-link">
                            See {project.en.title} <Icon />
                          </Link>
                        )}
                      </div>
                    </article>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <section className="rh-blog rh-shell" id="blog" aria-labelledby="blog-title">
          <Stop side="right" lead={64} />
          <header>
            <h2 id="blog-title">Latest articles</h2>
            <Link href="/blog" className="rh-text-link">
              View all <Icon />
            </Link>
          </header>
          {latestPosts.length === 0 ? (
            <p className="rh-empty">
              {content.available
                ? "還沒有文章，敬請期待！"
                : "Articles are temporarily unavailable. Please check back soon."}
            </p>
          ) : (
            <ul className="rh-posts">
              {latestPosts.map((post) => (
                <PostCard key={post.id} post={post} color={colorOf(post.category)} />
              ))}
            </ul>
          )}
        </section>

        <section className="rh-work" id="work" aria-labelledby="work-title">
          <header className="rh-head rh-shell">
            <Stop lead={72} />
            <h2 id="work-title">Selected work</h2>
            <Link href="/projects" className="rh-text-link">
              All projects <Icon />
            </Link>
          </header>
          {lead.length === 0 ? (
            <p className="rh-empty rh-shell">
              Projects are temporarily unavailable. Please check back soon.
            </p>
          ) : (
            <>
              <ul className="rh-projects rh-shell">
                {lead.map((document) => (
                  <ProjectRow key={document.slug} document={document} />
                ))}
              </ul>
              {minor.length > 0 && (
                <ul className="rh-minor rh-shell">
                  {minor.map((document) => (
                    <MinorProject key={document.slug} document={document} />
                  ))}
                </ul>
              )}
            </>
          )}
        </section>

        <section className="rh-contact" id="contact" aria-labelledby="contact-title">
          <div className="rh-panel">
            <div>
              {/* The route ends at the panel's top edge and its light spreads from there. */}
              <i className="rh-anchor rh-dock" data-stop data-lead={44} aria-hidden="true" />
              <h2 id="contact-title">Let’s work together</h2>
              <p>
                Have a project in mind? I’m always open to discussing new
                opportunities.
              </p>
              <a className="rh-mail" href={`mailto:${email}`}>
                {email}
              </a>
              <div className="rh-actions">
                <CopyEmail email={email} />
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rh-button rh-button-line"
                >
                  Download CV
                </a>
                <SocialLinks />
              </div>
            </div>
          </div>
          <footer>
            <p>© 2026 CdyTim. Built with Next.js and Supabase.</p>
            <a href="#main-content">Back to top</a>
          </footer>
        </section>
      </main>
    </PersonalThemeSwitcher>
  );
}

/** Names such as J-Sheng and Uni-President stay on one line. */
function keepHyphens(text = "") {
  return text.split(/(\w+(?:-\w+)+)/).map((part, index) =>
    index % 2 ? (
      <span key={index} className="rh-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/** The page is in English, but the articles are mostly not. */
const languageOf = (text: string) => (/[\u4e00-\u9fff]/.test(text) ? "zh-TW" : undefined);

/** The first point stays in view; the rest opens on request. */
function splitDescription(description: string) {
  const lines = description.split("\n").map((line) => line.trim()).filter(Boolean);
  const parts = lines.length > 1 ? lines : (lines[0]?.split(/(?<=\.)\s+(?=[A-Z])/) ?? []);
  return { lead: parts[0], more: lines.length > 1 ? parts.slice(1) : [parts.slice(1).join(" ")].filter(Boolean) };
}

/** The newest article runs across the page; the ones before it stand below. */
function PostCard({ post, color }: { post: PublicPost; color?: TopicColor }) {
  const { photo, sheet, stops, summary } = toEntry(post, () => color);
  return (
    <li data-reveal data-topic={color}>
      <Link href={`/blog/${post.id}`}>
        <div className="rh-post-art" data-sheet={sheet ? "" : undefined}>
          {photo ? (
            <Image
              src={photo}
              alt=""
              width={720}
              height={480}
              sizes="(max-width: 860px) 100vw, 440px"
              unoptimized={!isResizable(photo)}
            />
          ) : (
            <ArticleArt id={post.id} stops={stops} />
          )}
        </div>
        <div className="rh-post-copy">
          {post.category && (
            <p className="rh-topic" lang={languageOf(post.category)}>
              {post.category}
            </p>
          )}
          <h3 lang={languageOf(post.title)}>{post.title}</h3>
          <p className="rh-post-summary" lang={languageOf(summary)}>
            {summary}
          </p>
          <p className="rh-post-meta">
            <time dateTime={post.created_at}>
              {new Date(post.created_at).toLocaleDateString("en-GB", {
                year: "numeric",
                month: "short",
                day: "numeric",
                timeZone: "Asia/Taipei",
              })}
            </time>
            <span>{calculateReadTime(post.content)}</span>
          </p>
        </div>
      </Link>
    </li>
  );
}

/** An award, floating at the edge of the portrait. */
function AwardBadge({ slug, documents }: { slug: string; documents: ProjectDocument[] }) {
  const award = projectAward(slug);
  if (!award || !documents.some((document) => document.slug === slug)) return null;
  return (
    <Link href={`/projects/${slug}`} className="rh-badge" data-award={award.rank}>
      <strong>
        {award.result.en}, {award.year}
      </strong>
      <span>
        {award.project}, {award.competition.en}
      </span>
    </Link>
  );
}

function ProjectCopy({ document, tags = 4 }: { document: ProjectDocument; tags?: number }) {
  const project = document.en;
  const award = projectAward(document.slug);
  return (
    <div className="rh-project-copy">
      <p className="rh-kicker">
        {award
          ? `${award.result.en}, ${award.competition.en} ${award.year}`
          : project.status}
      </p>
      <h3>
        <Link href={`/projects/${document.slug}`}>{project.title}</Link>
      </h3>
      <p className="rh-summary">{project.summary}</p>
      <ul className="rh-tags" aria-label="Technologies">
        {project.stack.slice(0, tags).map((tech) => (
          <li key={tech}>{tech}</li>
        ))}
      </ul>
      <span className="rh-text-link" aria-hidden="true">
        Read project <Icon />
      </span>
    </div>
  );
}

function ProjectRow({ document }: { document: ProjectDocument }) {
  const screens = appScreens[document.slug];
  const cover = document.en.images[0];
  // Key art and the route map are dark scenes; app screens sit on a light panel.
  const scene = document.slug === "sigmile" || !screens;
  return (
    <li data-card>
      <article className="rh-project" data-scene={scene ? "" : undefined}>
        <ProjectCopy document={document} />
        {!screens && cover && (
          <div className="rh-cover">
            <Image
              src={cover.src}
              alt={cover.alt}
              width={1440}
              height={720}
              sizes="(max-width: 640px) 150vw, 1000px"
              unoptimized={!cover.src.startsWith("/")}
            />
          </div>
        )}
        {scene && !cover && <RoutePlan />}
        {screens && (
          <div className="rh-phones">
            {screens.map((screen) => (
              <div key={screen.src} className={screen.desktop ? "rh-laptop" : undefined}>
                <Image
                  src={screen.src}
                  alt={screen.alt}
                  width={screen.desktop ? 1280 : 640}
                  height={screen.desktop ? 979 : 1165}
                  sizes={
                    screen.desktop
                      ? "(max-width: 640px) 90vw, 560px"
                      : "(max-width: 640px) 44vw, 270px"
                  }
                />
              </div>
            ))}
          </div>
        )}
      </article>
    </li>
  );
}

function MinorProject({ document }: { document: ProjectDocument }) {
  const cover = document.en.images[0];
  return (
    <li data-card>
      <article className="rh-project rh-project-minor">
        <div className="rh-minor-art">
          {cover ? (
            <Image
              src={cover.src}
              alt={cover.alt}
              width={600}
              height={300}
              sizes="(max-width: 640px) 90vw, 520px"
              unoptimized={!cover.src.startsWith("/")}
            />
          ) : (
            <GridPuzzle />
          )}
        </div>
        <ProjectCopy document={document} tags={3} />
      </article>
    </li>
  );
}

/** For contest problems: a path found through a blocked grid. */
function GridPuzzle() {
  const blocked = [
    [1, 3], [1, 4], [3, 4], [3, 5], [5, 3], [5, 2], [3, 1], [0, 2], [7, 2],
    [7, 3], [9, 0], [9, 1], [9, 4], [11, 2], [10, 4], [2, 1], [5, 0], [7, 5],
  ];
  return (
    <svg className="rh-grid" viewBox="0 0 600 300" aria-hidden="true">
      <path
        className="rh-grid-lines"
        d="M0 50H600M0 100H600M0 150H600M0 200H600M0 250H600M50 0V300M100 0V300M150 0V300M200 0V300M250 0V300M300 0V300M350 0V300M400 0V300M450 0V300M500 0V300M550 0V300"
      />
      {blocked.map(([column, row]) => (
        <rect
          key={`${column}-${row}`}
          x={column * 50 + 5}
          y={row * 50 + 5}
          width={40}
          height={40}
          rx={8}
        />
      ))}
      <path
        className="rh-plan-route"
        d="M25 275H125V175H225V225H325V75H425V125H525V25H575"
        pathLength={1}
      />
      <circle className="rh-plan-drop" cx={25} cy={275} r={9} />
      <circle className="rh-plan-depot" cx={575} cy={25} r={11} />
    </svg>
  );
}

/** Delivery routes behind the driver app, drawn as the card scrolls in. */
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
    <svg className="rh-plan" viewBox="0 0 640 430" aria-hidden="true">
      <path
        className="rh-plan-streets"
        d="M0 50H640M0 90H640M0 120H640M0 170H640M0 210H640M0 270H640M0 330H640M0 370H640M60 0V430M140 0V430M180 0V430M300 0V430M420 0V430M460 0V430M540 0V430M580 0V430"
      />
      {routes.map((d) => (
        <path key={d} className="rh-plan-route" d={d} pathLength={1} />
      ))}
      {drops.map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} className="rh-plan-drop" cx={cx} cy={cy} r={7} />
      ))}
      <circle className="rh-plan-depot" cx={300} cy={210} r={13} />
    </svg>
  );
}

/** A point the scroll route passes through, turning `lead` px above it. */
function Stop({ side = "left", lead }: { side?: "left" | "right"; lead?: number }) {
  return (
    <i className="rh-anchor rh-stop" data-stop data-side={side} data-lead={lead} aria-hidden="true" />
  );
}
