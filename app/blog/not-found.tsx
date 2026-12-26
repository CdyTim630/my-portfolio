import Link from "next/link";
import BlogFooter from "@/components/blog/BlogFooter";
import PostRows from "@/components/blog/PostRows";
import HomeMotion from "@/components/personal/HomeMotion";
import PersonalNavbar from "@/components/personal/PersonalNavbar";
import Icon from "@/components/portfolio/Icon";
import { toEntry } from "@/components/blog/article";
import { topicColorOf } from "@/lib/topic-color";
import { getPublicContent } from "@/lib/public-content";

// BlogLayout already provides the shared theme and its control.
export default async function ArticleNotFound() {
  const { posts, categories } = await getPublicContent();
  const colorOf = topicColorOf(categories);
  return (
    <main id="main-content" className="rh bl bl-index">
      {/* Without articles there are no stops for the route to pass. */}
      {posts.length > 0 && <HomeMotion />}
      <PersonalNavbar />
      <div className="rh-shell" lang="zh-Hant-TW">
        <header className="bl-top bl-missing">
          <p className="bl-code">404</p>
          <h1>找不到這篇文章</h1>
          <p>它可能已經搬走，或是還沒有發布。</p>
          <Link href="/blog" className="rh-button rh-button-solid">
            回到所有文章
            <Icon />
          </Link>
        </header>
        {posts.length > 0 && (
          <div className="bl-route">
            <i className="rh-anchor bl-enter" data-stop="" aria-hidden="true" />
            <PostRows entries={posts.slice(0, 3).map((post) => toEntry(post, colorOf))} />
          </div>
        )}
      </div>
      <BlogFooter />
    </main>
  );
}
