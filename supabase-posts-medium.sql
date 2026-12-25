-- Records where a post was cross-posted on Medium (可安全重複執行).
-- Additive only: existing rows and RLS policies are unchanged.
ALTER TABLE public.posts
ADD COLUMN IF NOT EXISTS medium_url TEXT;

-- Let the Data API see the new column immediately.
NOTIFY pgrst, 'reload schema';
