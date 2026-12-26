import type { PublicPost } from "@/lib/public-content";
import type { TopicColor } from "@/lib/topic-color";
import { calculateReadTime } from "@/lib/reading-time";

export type Photo = { src: string; alt: string; width?: number; height?: number };
export type Block =
  | { kind: "text"; source: string }
  | { kind: "photos"; photos: Photo[] };
export type Section = { id: string; title: string | null; blocks: Block[] };

const fence = /^ {0,3}(`{3,}|~{3,})/;
const heading = /^ {0,3}#{1,2} +(.+?)(?: +#+)?\s*$/;
const photo = /^!\[([^\]]*)\]\((\S+?)(?:\s+"[^"]*")?\)\s*$/;
const definition = /^ {0,3}\[[^\]^][^\]]*\]:\s*\S+/;
const footnote = /^ {0,3}\[\^[^\]]+\]:/m;

/**
 * Cuts an article at its main headings, and lifts photos that stand on their own
 * line out of the text, so each section can be a stop on the reading route and
 * photos can be laid out together. The words themselves are never changed.
 */
export function splitArticle(content: string): Section[] {
  // Footnotes only resolve when the whole article is rendered in one piece.
  if (footnote.test(content))
    return [{ id: "s-0", title: null, blocks: [{ kind: "text", source: content }] }];

  const lines = content.split(/\r?\n/);
  const definitions = lines.filter((line) => definition.test(line)).join("\n");
  const sections: Section[] = [{ id: "s-0", title: null, blocks: [] }];
  let text: string[] = [];
  let open: string | null = null;

  function flush() {
    const source = text.join("\n");
    text = [];
    if (!source.trim()) return;
    sections.at(-1)!.blocks.push({
      kind: "text",
      source: definitions ? `${source}\n\n${definitions}` : source,
    });
  }

  for (const line of lines) {
    const mark = line.match(fence)?.[1];
    if (open) {
      if (mark?.startsWith(open)) open = null;
      text.push(line);
      continue;
    }
    if (mark) open = mark;
    const title = line.match(heading)?.[1];
    const image = line.match(photo);
    if (title) {
      flush();
      sections.push({ id: `s-${sections.length}`, title: plain(title), blocks: [] });
      text.push(line);
    } else if (image) {
      flush();
      const blocks = sections.at(-1)!.blocks;
      const last = blocks.at(-1);
      const entry = { src: image[2], alt: image[1] };
      if (last?.kind === "photos") last.photos.push(entry);
      else blocks.push({ kind: "photos", photos: [entry] });
    } else text.push(line);
  }
  flush();
  return sections.filter((section) => section.blocks.length > 0);
}

export type Item =
  | Block
  | { kind: "beside"; source: string; photo: Photo; textFirst: boolean }
  | { kind: "pair"; halves: { source: string; photo: Photo }[] };

/**
 * Gives upright photos company, since one alone leaves half the column empty:
 * two short lines with a photo each share a row, and a single one stands beside
 * the paragraph before or after it. The order of reading never changes.
 */
export function arrange(given: Block[]): Item[] {
  const blocks = given.flatMap(paragraphs);
  const items: Item[] = [];
  let at = 0;
  while (at < blocks.length) {
    const line = shortText(blocks[at], 160);
    const photo = uprightPhoto(blocks[at + 1]);
    const nextLine = shortText(blocks[at + 2], 160);
    const before = shortText(blocks[at], 280);
    const nextPhoto = uprightPhoto(blocks[at + 3]);
    if (line && photo && nextLine && nextPhoto) {
      items.push({
        kind: "pair",
        halves: [
          { source: line, photo },
          { source: nextLine, photo: nextPhoto },
        ],
      });
      at += 4;
    } else if (before && photo) {
      items.push({ kind: "beside", source: before, photo, textFirst: true });
      at += 2;
    } else {
      const own = uprightPhoto(blocks[at]);
      const after = shortText(blocks[at + 1], 280);
      // A line that leads on to the next photo stays with that one.
      if (own && after && blocks[at + 2]?.kind !== "photos") {
        items.push({ kind: "beside", source: after, photo: own, textFirst: false });
        at += 2;
        continue;
      }
      const block = blocks[at++];
      const last = items.at(-1);
      if (block.kind === "text" && last?.kind === "text")
        items[items.length - 1] = { kind: "text", source: `${last.source}\n\n${block.source}` };
      else items.push(block);
    }
  }
  return items;
}

/** Plain paragraphs and headings one by one; anything richer has to stay in one piece. */
function paragraphs(block: Block): Block[] {
  if (block.kind !== "text") return [block];
  const parts = block.source
    .replace(/^(#{1,6} .*)\n(?=\S)/gm, "$1\n\n")
    .split(/\n\s*\n/)
    .filter((part) => part.trim());
  if (parts.some((part) => /^(\s|>|\||<|[-*+] |\d+[.)] |`{3}|~{3}|\[[^\]]+\]:)/m.test(part)))
    return [block];
  return parts.map((source) => ({ kind: "text", source }));
}

const shortText = (block: Block | undefined, most: number) =>
  block?.kind === "text" &&
  block.source.length < most &&
  !/^\s*(#|>|\||<|[-*+] |\d+[.)] |`{3}|~{3})/m.test(block.source)
    ? block.source
    : null;

function uprightPhoto(block?: Block) {
  if (block?.kind !== "photos" || block.photos.length !== 1) return null;
  const [photo] = block.photos;
  return photo.width && photo.height && photo.width < photo.height * 0.9 ? photo : null;
}

/** Inline Markdown without its marks, for labels and previews. */
function plain(source: string) {
  return source
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__|~~|`)/g, "")
    .replace(/^\*|\*$/g, "")
    .trim();
}

/** "20260103~20260106" reads as "2026/01/03 – 2026/01/06". */
export function readableExcerpt(excerpt: string | null) {
  return (excerpt ?? "")
    .replace(/(?<!\d)(\d{4})(\d{2})(\d{2})(?!\d)/g, "$1/$2/$3")
    .replace(/\s*~\s*/g, " – ")
    .trim();
}

function openingLine(content: string) {
  const line = content
    .split(/\r?\n/)
    .map((entry) => entry.trim())
    .find((entry) => entry && !/^(#|!\[|>|[-*+] |\d+\. |https?:|\||```|~~~)/.test(entry));
  return line ? plain(line) : "";
}

export type PostEntry = {
  id: number;
  title: string;
  category: string | null;
  date: string;
  readTime: string;
  summary: string;
  photo: string | null;
  /** The photo is a screenshot of a page. */
  sheet: boolean;
  /** The colour of its category. */
  color?: TopicColor;
  /** How many sections it has. */
  stops: number;
  /** Everything the search looks through. */
  text: string;
};

/**
 * The photo that stands for an article when its first one does not: a photo of the
 * team instead of a screenshot with other people's details, a timetable instead of grades.
 */
const preferredPhotos = [
  "b0890473-40bb-4bac-970e-fe80e0f9e740",
  "f4b4eee0-d7a8-49e6-bcdb-7b855dcca903",
];

/** Pages of text and numbers: shown as a sheet on the topic's colour, not edge to edge. */
const sheets = ["f4b4eee0-d7a8-49e6-bcdb-7b855dcca903", "55b1a410-6b37-4696-ad6d-0ee78cf6ce55"];

/** A cover set in the admin always wins; an article without any picture has none. */
function pickPhoto(cover: string | null, photos: string[]) {
  return (
    cover ||
    photos.find((src) => preferredPhotos.some((id) => src.includes(id))) ||
    // Travel stories tend to open with a ticket or a poster, and show the place after that.
    (photos.length >= 6 ? photos[1] : photos[0]) ||
    null
  );
}

/** What a row in a list of articles shows. */
export function toEntry(
  post: PublicPost,
  colorOf: (category: string | null) => TopicColor | undefined,
): PostEntry {
  const excerpt = readableExcerpt(post.excerpt);
  const opening = openingLine(post.content);
  const photos = Array.from(
    post.content.matchAll(/^!\[[^\]]*\]\((\S+?)(?:\s[^)]*)?\)/gm),
    ([, src]) => src,
  );
  const photo = pickPhoto(post.cover_image, photos);
  return {
    id: post.id,
    title: post.title,
    category: post.category,
    date: post.created_at,
    readTime: readingTime(post.content),
    // A bare date range or course number says little, so the opening line follows it.
    summary: /\p{L}/u.test(excerpt)
      ? excerpt
      : [post.title.includes(excerpt) ? "" : excerpt, opening].filter(Boolean).join("，"),
    photo,
    sheet: sheets.some((id) => photo?.includes(id)),
    color: colorOf(post.category),
    stops: splitArticle(post.content).length,
    text: plain(post.content.replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/[#>*`]/g, " ")).replace(/\s+/g, " "),
  };
}

export function readingTime(content: string) {
  return `約 ${parseInt(calculateReadTime(content), 10)} 分鐘`;
}

export function formatDate(date: string) {
  return new Date(date).toLocaleDateString("zh-TW", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Taipei",
  });
}

/** The page is English around the articles, so Chinese text says so itself. */
export function languageOf(text: string) {
  return /[\u4e00-\u9fff]/.test(text) ? "zh-Hant-TW" : "en";
}
