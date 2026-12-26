import { Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BlogFooter from "@/components/blog/BlogFooter";
import Photos from "@/components/blog/Photos";
import PhotoViewer from "@/components/blog/PhotoViewer";
import ReadingRoute from "@/components/blog/ReadingRoute";
import { withSizes } from "@/components/blog/photo-size";
import MarkdownContent from "@/components/MarkdownContent";
import PersonalNavbar from "@/components/personal/PersonalNavbar";
import Icon from "@/components/portfolio/Icon";
import ShareAndComments from "@/components/ShareAndComments";
import SpotifyEmbed from "@/components/SpotifyEmbed";
import {
  arrange,
  formatDate,
  type Photo,
  languageOf,
  readableExcerpt,
  readingTime,
  splitArticle,
} from "@/components/blog/article";
import { topicColorOf } from "@/lib/topic-color";
import { getMediumUrl, getPublicContent, getPublishedPost } from "@/lib/public-content";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { post } = await getPublishedPost(id);
  if (!post)
    return {
      title: "Article unavailable",
      robots: { index: false, follow: true },
    };
  return {
    title: post.title,
    description: post.excerpt || post.content.slice(0, 160),
    alternates: { canonical: `/blog/${post.id}` },
    openGraph: {
      title: post.title,
      description: post.excerpt || undefined,
      type: "article",
      publishedTime: post.created_at,
      modifiedTime: post.updated_at,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { post, available } = await getPublishedPost(id);
  if (!available)
    return (
      <main id="main-content" className="rh bl">
        <PersonalNavbar />
        <div className="rh-shell">
          <section className="bl-top bl-status" role="status">
            <h1>Article temporarily unavailable</h1>
            <p>The archive could not be reached. Please try again later.</p>
            <Link href="/blog" className="rh-button rh-button-solid">
              Back to Blog
            </Link>
          </section>
        </div>
        <BlogFooter />
      </main>
    );

  if (!post) {
    notFound();
  }

  const [mediumUrl, { posts, categories }] = await Promise.all([
    getMediumUrl(post.id),
    getPublicContent(),
  ]);
  // Posts run from new to old, so the next stop is the one before this in time.
  const place = posts.findIndex((entry) => entry.id === post.id);
  const next = place < 0 ? undefined : (posts[place + 1] ?? posts[0]);
  const following = next?.id === post.id ? undefined : next;

  const colorOf = topicColorOf(categories);
  const color = colorOf(post.category);
  const nextColor = following && colorOf(following.category);

  const sections = splitArticle(post.content);
  const photos = sections.flatMap(({ blocks }) =>
    blocks.flatMap((block) => (block.kind === "photos" ? block.photos : [])),
  );
  await withSizes(photos);
  const show = (group: Photo[]) => (
    <Photos
      photos={group}
      first={photos.indexOf(group[0]) + 1}
      total={photos.length}
      title={post.title}
    />
  );
  const excerpt = readableExcerpt(post.excerpt);
  const lead = post.title.includes(excerpt) ? "" : excerpt;

  return (
    <main id="main-content" className="rh bl">
      <PersonalNavbar />
      <div className="bl-layout" data-topic={color} lang="zh-Hant-TW">
        <Link href="/blog" className="rh-text-link bl-back">
          <Icon />
          所有文章
        </Link>
        <ReadingRoute
          stations={[
            ...sections.map(({ id, title }) => ({ id, title: title ?? "開頭" })),
            { id: "comments", title: "留言" },
          ]}
        />
        {/* The article's own boxes sit straight on the page grid, beside its route. */}
        <article lang={languageOf(post.content)}>
          <header className="bl-head">
            <h1>{post.title}</h1>
            {lead && <p className="bl-lead">{lead}</p>}
            <p className="bl-meta">
              {post.category && <span className="bl-chip">{post.category}</span>}
              <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
              <span>{readingTime(post.content)}</span>
            </p>
          </header>
          <i className="bl-entry" aria-hidden="true" />
          <PhotoViewer className="bl-body">
            {post.spotify_track_id && <SpotifyEmbed trackId={post.spotify_track_id} />}
            {sections.map((section) => (
              <section key={section.id} id={section.id}>
                {arrange(section.blocks).map((item, at) => {
                  if (item.kind === "text") return <Text key={at} source={item.source} />;
                  if (item.kind === "photos") return <Fragment key={at}>{show(item.photos)}</Fragment>;
                  if (item.kind === "beside")
                    return (
                      <div key={at} className="bl-beside">
                        {item.textFirst && <Text source={item.source} />}
                        {show([item.photo])}
                        {!item.textFirst && <Text source={item.source} />}
                      </div>
                    );
                  return (
                    <div key={at} className="bl-pair">
                      {item.halves.map(({ source, photo }) => (
                        <div key={photo.src}>
                          <Text source={source} />
                          {show([photo])}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </section>
            ))}
          </PhotoViewer>
        </article>

        {/* Kept outside <article> so importers such as Medium only pick up the writing. */}
        <div className="bl-after">
          {mediumUrl && (
            <a
              href={mediumUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rh-text-link"
            >
              也可以在 Medium 閱讀這篇文章 <Icon name="external" />
            </a>
          )}
          <ShareAndComments postId={post.id} />
        </div>

        <i className="bl-exit" data-topic={nextColor} aria-hidden="true">
          <i />
        </i>
      </div>

      {following && (
        <div className="bl-next" data-topic={nextColor} lang="zh-Hant-TW">
          <div className="rh-panel">
            <p>下一篇</p>
            <h2>
              <Link href={`/blog/${following.id}`}>{following.title}</Link>
            </h2>
            <p>
              {following.category && <span>{following.category}</span>}
              <span>
                <time dateTime={following.created_at}>{formatDate(following.created_at)}</time>
              </span>
              <span>{readingTime(following.content)}</span>
            </p>
          </div>
        </div>
      )}
      <BlogFooter />
    </main>
  );
}

function Text({ source }: { source: string }) {
  return (
    <div className="bl-prose">
      <MarkdownContent>{source}</MarkdownContent>
    </div>
  );
}
