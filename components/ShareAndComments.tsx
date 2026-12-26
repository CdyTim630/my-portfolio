'use client';

import { useState, useEffect, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { getSupabaseConfig } from '@/lib/supabase/config';

const unavailable = '留言功能暫時無法使用。';
const loadFailed = '留言載入失敗，請稍後再試。';

interface Comment {
  id: string;
  author_name: string;
  content: string;
  created_at: string;
}

interface ShareAndCommentsProps {
  postId: number;
}

export default function ShareAndComments({ postId }: ShareAndCommentsProps) {
  const supabase = useMemo(() => getSupabaseConfig() ? createClient() : null, []);
  const [commentError, setCommentError] = useState("");
  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoadingComments, setIsLoadingComments] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCommentForm, setShowCommentForm] = useState(false);
  const [shared, setShared] = useState<'copied' | 'instagram' | 'failed' | null>(null);
  const [posted, setPosted] = useState(false);
  const [form, setForm] = useState({
    authorName: '',
    content: '',
  });

  // 載入留言
  useEffect(() => {
    async function loadComments() {
      if (!supabase) { setCommentError(unavailable); setIsLoadingComments(false); return; }
      try {
      const { data, error } = await supabase
        .from('comments')
        .select('*')
        .eq('post_id', postId)
        .order('created_at', { ascending: false });

      if (!error && data) {
        setComments(data);
      }
      if (error) setCommentError(loadFailed);
      } catch { setCommentError(loadFailed); }
      finally { setIsLoadingComments(false); }
    }
    loadComments();
  }, [postId, supabase]);

  useEffect(() => {
    if (!shared) return;
    const timer = setTimeout(() => setShared(null), 4000);
    return () => clearTimeout(timer);
  }, [shared]);

  // 複製連結；Instagram 不支援直接網頁分享，所以也是複製後請讀者自己貼上
  const copyLink = (result: 'copied' | 'instagram') =>
    Promise.resolve(navigator.clipboard?.writeText(window.location.href) ?? Promise.reject()).then(
      () => setShared(result),
      () => setShared('failed'),
    );

  // 分享到 LinkedIn
  const handleShareLinkedIn = () => {
    const url = window.location.href;
    const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
    window.open(linkedInUrl, '_blank', 'noopener,noreferrer,width=600,height=600');
  };

  // 提交留言
  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.authorName.trim() || !form.content.trim()) {
      setCommentError('請填寫顯示名稱和留言內容。');
      return;
    }

    if (!supabase) { setCommentError(unavailable); return; }
    if (form.authorName.trim().length > 50 || form.content.trim().length > 500) { setCommentError('名稱最多 50 字，留言最多 500 字。'); return; }
    setCommentError('');
    setIsSubmitting(true);
    try {
      const { data, error } = await supabase
        .from('comments')
        .insert([
          {
            post_id: postId,
            author_name: form.authorName.trim(),
            content: form.content.trim(),
          },
        ])
        .select()
        .single();

      if (error) throw error;

      // 新增留言到列表頂部
      setComments([data, ...comments]);
      setForm({ authorName: '', content: '' });
      setShowCommentForm(false);
      setPosted(true);
    } catch (error) {
      console.error('Error posting comment:', error);
      setCommentError('留言發布失敗，請稍後再試。');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="bl-share">
        <p aria-live="polite">
          {shared === 'copied'
            ? '連結已複製。'
            : shared === 'instagram'
              ? '連結已複製，到 Instagram 貼上就能分享。'
              : shared === 'failed'
                ? '無法複製，請直接複製瀏覽器上的網址。'
                : '喜歡這篇文章嗎？分享出去！'}
        </p>
        <div>
          <button type="button" data-brand="instagram" aria-label="分享到 Instagram" onClick={() => copyLink('instagram')}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
            </svg>
          </button>
          <button type="button" data-brand="linkedin" aria-label="分享到 LinkedIn" onClick={handleShareLinkedIn}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
            </svg>
          </button>
          <button type="button" aria-label="複製連結" onClick={() => copyLink('copied')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {shared === 'copied' || shared === 'instagram' ? (
                <path d="M5 13l4 4L19 7" />
              ) : (
                <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
              )}
            </svg>
          </button>
        </div>
      </div>

      <section id="comments" className="bl-comments" aria-labelledby="comments-title">
        <header>
          <h2 id="comments-title">
            留言{comments.length > 0 && <small>{comments.length}</small>}
          </h2>
          {supabase && (
            <button
              type="button"
              className={`rh-button ${showCommentForm ? 'rh-button-line' : 'rh-button-solid'}`}
              aria-expanded={showCommentForm}
              onClick={() => {
                setPosted(false);
                setShowCommentForm(!showCommentForm);
              }}
            >
              {showCommentForm ? '取消' : '寫留言'}
            </button>
          )}
        </header>

        <p className="bl-notice" role="status">
          {commentError || (posted ? '留言已發布！' : '')}
        </p>

        {showCommentForm && (
          <form onSubmit={handleSubmitComment}>
            <label htmlFor="comment-author">顯示名稱</label>
            <input
              id="comment-author"
              type="text"
              autoComplete="name"
              value={form.authorName}
              onChange={(e) => setForm({ ...form, authorName: e.target.value })}
              placeholder="你的名字"
              required
              maxLength={50}
            />
            <label htmlFor="comment-content">留言內容</label>
            <textarea
              id="comment-content"
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="寫下你的想法"
              rows={4}
              required
              maxLength={500}
            />
            <div>
              <button type="submit" disabled={isSubmitting} className="rh-button rh-button-solid">
                {isSubmitting ? '發布中…' : '發布留言'}
              </button>
              <small>{form.content.length} / 500</small>
            </div>
          </form>
        )}

        {isLoadingComments ? (
          <p className="bl-quiet">載入留言中…</p>
        ) : comments.length > 0 ? (
          <ul>
            {comments.map((comment) => (
              <li key={comment.id}>
                <span aria-hidden="true">{Array.from(comment.author_name)[0]?.toUpperCase()}</span>
                <div>
                  <p>
                    <strong>{comment.author_name}</strong>
                    <time dateTime={comment.created_at}>
                      {new Date(comment.created_at).toLocaleDateString('zh-TW', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </time>
                  </p>
                  <p>{comment.content}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          !commentError && !showCommentForm && (
            <p className="bl-quiet">還沒有人留言，成為第一個留言的人吧！</p>
          )
        )}
      </section>
    </>
  );
}
