"use client";

import { useRef, useState } from "react";
import MarkdownContent from "@/components/MarkdownContent";
import { isMediumStoryUrl, mediumImportUrl, toPortableHtml } from "@/lib/medium";
import { siteUrl } from "@/lib/seo";
import { createClient } from "@/lib/supabase/client";

interface MediumPanelProps {
  post: { id: number; title: string; content: string; medium_url?: string | null };
  onSaved: (mediumUrl: string | null) => void;
}

// PostgREST and PostgreSQL codes for a column that does not exist yet.
const missingColumnCodes = ["PGRST204", "42703"];

const secondaryButton =
  "cursor-pointer rounded-lg border border-[#18181B]/10 bg-white px-3 py-2 text-sm font-medium text-[#3F3F46] transition-colors hover:bg-[#E4E4E7] disabled:cursor-not-allowed disabled:opacity-60";

export default function MediumPanel({ post, onSaved }: MediumPanelProps) {
  const articleRef = useRef<HTMLDivElement>(null);
  const [mediumUrl, setMediumUrl] = useState(post.medium_url ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState<{ text: string; isError?: boolean } | null>(null);
  // Always the public origin: Medium cannot reach a localhost or preview address.
  const articleUrl = `${siteUrl}/blog/${post.id}`;
  const inputId = `medium-url-${post.id}`;

  async function copyUrlAndOpenMedium() {
    try {
      await navigator.clipboard.writeText(articleUrl);
      setNotice({ text: "已複製文章網址，請在 Medium 匯入頁貼上。" });
    } catch {
      setNotice({ text: "無法自動複製，請手動複製上方的文章網址。", isError: true });
    }
    window.open(mediumImportUrl, "_blank", "noopener,noreferrer");
  }

  async function copyArticle() {
    if (!articleRef.current) return;
    try {
      const html = toPortableHtml(articleRef.current, siteUrl);
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": new Blob([html], { type: "text/html" }),
          "text/plain": new Blob([`${post.title}\n\n${post.content}`], { type: "text/plain" }),
        }),
      ]);
      setNotice({ text: "已複製全文，可以直接貼到 Medium 的新文章。" });
    } catch {
      setNotice({ text: "無法複製全文，請確認瀏覽器允許存取剪貼簿。", isError: true });
    }
  }

  async function saveMediumUrl(event: React.FormEvent) {
    event.preventDefault();
    const nextUrl = mediumUrl.trim() || null;
    if (nextUrl && !isMediumStoryUrl(nextUrl)) {
      setNotice({ text: "請貼上已發布的 Medium 文章網址（https://medium.com/…），不是編輯頁網址。", isError: true });
      return;
    }

    setIsSaving(true);
    setNotice(null);
    try {
      // Selecting the row back turns a write blocked by RLS into an error.
      const { error } = await createClient()
        .from("posts")
        .update({ medium_url: nextUrl })
        .eq("id", post.id)
        .select("id")
        .single();
      if (error) {
        setNotice({
          text: missingColumnCodes.includes(error.code)
            ? "資料庫還沒有 medium_url 欄位，請先在 Supabase 執行 supabase-posts-medium.sql。"
            : "儲存失敗，請稍後再試。",
          isError: true,
        });
        return;
      }
      onSaved(nextUrl);
      setNotice({ text: nextUrl ? "已儲存，文章頁約 5 分鐘內會顯示 Medium 連結。" : "已移除 Medium 連結。" });
    } catch {
      setNotice({ text: "儲存失敗，請稍後再試。", isError: true });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section
      aria-label={`發到 Medium：${post.title}`}
      className="mt-5 space-y-5 rounded-xl border border-[#18181B]/10 bg-[#F4F4F5] p-5 text-sm text-[#3F3F46]"
    >
      <div>
        <h4 className="font-semibold text-[#09090B]">1. 匯入文章</h4>
        <p className="mt-1">在 Medium 貼上這個網址並匯入，檢查排版後發布。剛修改過的文章請等 5 分鐘再匯入。</p>
        <p className="mt-2 break-all font-mono text-xs text-[#52525B]">{articleUrl}</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={copyUrlAndOpenMedium}
            className="cursor-pointer rounded-lg bg-[#18181B] px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-[#3F3F46]"
          >
            複製網址並開啟 Medium
          </button>
          <a href={mediumImportUrl} target="_blank" rel="noopener noreferrer" className="text-[#2563EB] hover:underline">
            沒有自動開啟？
          </a>
        </div>
      </div>

      <div>
        <h4 className="font-semibold text-[#09090B]">匯入失敗時</h4>
        <p className="mt-1">
          複製全文貼到 Medium 的新文章，再到文章設定的 Advanced Settings，把 canonical link 設成上面的網址。
        </p>
        <button type="button" onClick={copyArticle} className={`mt-3 ${secondaryButton}`}>
          複製全文
        </button>
      </div>

      <form onSubmit={saveMediumUrl}>
        <label htmlFor={inputId} className="font-semibold text-[#09090B]">
          2. 貼回 Medium 文章網址
        </label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            id={inputId}
            type="text"
            inputMode="url"
            value={mediumUrl}
            onChange={(event) => setMediumUrl(event.target.value)}
            placeholder="https://medium.com/@you/…"
            className="min-w-0 flex-1 rounded-lg border border-[#18181B]/10 bg-white px-3 py-2 text-[#09090B] outline-none focus:border-[#2563EB]"
          />
          <button type="submit" disabled={isSaving} className={secondaryButton}>
            {isSaving ? "儲存中…" : "儲存"}
          </button>
        </div>
      </form>

      <p role="status" className={notice?.isError ? "text-red-700" : "text-green-700"}>
        {notice?.text}
      </p>

      {/* Rendered only as the source for 複製全文, using the same Markdown policy as the public page. */}
      <div ref={articleRef} hidden>
        <h1>{post.title}</h1>
        <MarkdownContent>{post.content}</MarkdownContent>
      </div>
    </section>
  );
}
