
CREATE TABLE public.videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  video_url text NOT NULL,
  video_type text NOT NULL DEFAULT 'youtube',
  thumbnail_url text,
  duration_seconds integer,
  file_size_bytes integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Videos viewable by everyone" ON public.videos FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create videos" ON public.videos FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own videos" ON public.videos FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Add is_anonymous column to comments
ALTER TABLE public.comments ADD COLUMN IF NOT EXISTS is_anonymous boolean NOT NULL DEFAULT false;
