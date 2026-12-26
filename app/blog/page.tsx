import type { Metadata } from "next";
import Link from "next/link";
import BlogFooter from "@/components/blog/BlogFooter";
import BlogList from "@/components/BlogList";
import HomeMotion from "@/components/personal/HomeMotion";
import PersonalNavbar from "@/components/personal/PersonalNavbar";
import Icon from "@/components/portfolio/Icon";
import { toEntry } from "@/components/blog/article";
import { topicColorOf } from "@/lib/topic-color";
import { getPublicContent } from "@/lib/public-content";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Notes on software, learning, and life at National Taiwan University.",
  alternates: { canonical: "/blog" },
};

export default async function BlogPage() {
  const { posts, categories, available } = await getPublicContent();
  const colorOf = topicColorOf(categories);

  return (
    <main id="main-content" className="rh bl bl-index">
      {/* Without articles there are no stops for the route to pass. */}
      {posts.length > 0 && <HomeMotion />}
      <PersonalNavbar />
      <div className="rh-shell">
        <header className="bl-top">
          <h1>
            <span className="animate-gradient-text">Blog</span>
          </h1>
          {posts.length > 0 && (
            <p lang="zh-Hant-TW">
              記錄生活、課業、心得等等。共 {posts.length} 篇文章。
            </p>
          )}
        </header>
        {!available && posts.length === 0 ? (
          <div role="status" className="bl-status">
            <h2>Writing is temporarily unavailable</h2>
            <p>
              The article archive could not be loaded. You can still explore the
              project case studies.
            </p>
            <Link href="/portfolio" className="rh-button rh-button-solid">
              View portfolio
              <Icon />
            </Link>
          </div>
        ) : (
          <BlogList
            entries={posts.map((post) => toEntry(post, colorOf))}
            categories={categories.map(({ name }) => name)}
          />
        )}
      </div>
      <BlogFooter />
    </main>
  );
}
