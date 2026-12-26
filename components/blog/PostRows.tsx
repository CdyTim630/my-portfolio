import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/portfolio/Icon";
import { isResizable } from "@/lib/cms-images";
import ArticleArt from "./ArticleArt";
import { formatDate, languageOf, type PostEntry } from "./article";

/** Article rows on the scroll route: one stop per article. */
export default function PostRows({
  entries,
  isHidden,
  query = "",
}: {
  entries: PostEntry[];
  isHidden?: (entry: PostEntry) => boolean;
  query?: string;
}) {
  return (
    <ol className="bl-rows" lang="zh-Hant-TW">
      {entries.map((entry) => {
        // Filtered rows stay mounted, so the route and reveals keep their elements.
        const hidden = isHidden?.(entry) ?? false;
        return (
          <li key={entry.id} hidden={hidden} data-topic={entry.color}>
            <i
              className="rh-anchor rh-stop"
              data-stop={hidden ? undefined : ""}
              data-side="left"
              aria-hidden="true"
            />
            {/* The stop stays put while its row settles, so the route can be measured. */}
            <div data-reveal="">
              <Link href={`/blog/${entry.id}`}>
                <time dateTime={entry.date}>{formatDate(entry.date)}</time>
                <div>
                  <h2 lang={languageOf(entry.title)}>
                    <Marked text={entry.title} query={query} />
                  </h2>
                  <p className="bl-summary">
                    <Marked text={snippet(entry, query)} query={query} />
                  </p>
                  <p className="bl-meta">
                    {entry.category && <span className="bl-chip">{entry.category}</span>}
                    <span>{entry.readTime}</span>
                  </p>
                </div>
                {entry.photo ? (
                  <span className="rh-thumb" data-sheet={entry.sheet ? "" : undefined}>
                    <Image
                      src={entry.photo}
                      alt=""
                      width={360}
                      height={240}
                      sizes="180px"
                      unoptimized={!isResizable(entry.photo)}
                    />
                  </span>
                ) : (
                  <ArticleArt id={entry.id} stops={entry.stops} />
                )}
                <Icon />
              </Link>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** When only the article body matches, the row shows the sentence that does. */
function snippet({ title, summary, text }: PostEntry, query: string) {
  if (!query || includes(title, query) || includes(summary, query)) return summary;
  const at = text.toLowerCase().indexOf(query.toLowerCase());
  if (at < 0) return summary;
  const from = Math.max(0, at - 24);
  return `${from ? "…" : ""}${text.slice(from, at + query.length + 60)}…`;
}

const includes = (text: string, query: string) =>
  text.toLowerCase().includes(query.toLowerCase());

function Marked({ text, query }: { text: string; query: string }) {
  const at = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + query.length)}</mark>
      {text.slice(at + query.length)}
    </>
  );
}
