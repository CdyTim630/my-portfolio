import SocialLinks from "@/components/personal/SocialLinks";
import type { PortfolioLocale } from "@/lib/portfolio-locale";
import { projectCollections } from "@/lib/project-collections";
import { buildRoute } from "@/lib/route-path";

const email = "b13705020@ntu.edu.tw";

/** All five lines end here, at the address. */
export default function ContactPanel({
  resumeUrl,
  locale,
}: {
  resumeUrl: string;
  locale: PortfolioLocale;
}) {
  const zh = locale === "zh-TW";
  return (
    <section className="wk-contact wk-shell" id="contact" aria-labelledby="contact-title">
      <div className="wk-panel" data-rise="0.3">
        <svg viewBox="0 0 600 360" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
          {projectCollections.map((collection, index) => {
            const from = 30 + index * 75;
            const to = 180 + (index - 2) * 12;
            const turn = 330 - Math.abs(index - 2) * 36;
            const route = buildRoute(
              from === to
                ? [{ x: 900, y: from }, { x: 96, y: to }]
                : [{ x: 900, y: from }, { x: turn, y: from }, { x: turn, y: to }, { x: 96, y: to }],
              22,
            );
            return <path key={collection.id} data-line={collection.id} d={route.d} pathLength={1} />;
          })}
          <rect x="78" y="146" width="24" height="68" rx="12" />
        </svg>
        <div>
          <h2 id="contact-title">{zh ? "歡迎聊聊。" : "Let’s connect."}</h2>
          <p>
            {zh
              ? "實習機會、專案合作，或只是打聲招呼。"
              : "For internships, collaborations, or just a quick hello."}
          </p>
          <a className="wk-mail" href={`mailto:${email}`}>{email}</a>
          <div className="wk-contact-links">
            <a className="wk-button wk-button-line" href={resumeUrl} target="_blank" rel="noreferrer">
              {zh ? "履歷" : "Resume"}
            </a>
            <SocialLinks />
          </div>
        </div>
      </div>
    </section>
  );
}
