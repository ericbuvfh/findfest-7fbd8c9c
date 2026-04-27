
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS promo_video_url text,
  ADD COLUMN IF NOT EXISTS video_file text,
  ADD COLUMN IF NOT EXISTS slideshow_data jsonb;

UPDATE public.events
SET video_url = NULL
WHERE video_url ILIKE '%youtube%' OR video_url ILIKE '%youtu.be%';

DROP VIEW IF EXISTS public.events_with_counts;

ALTER TABLE public.events DROP COLUMN IF EXISTS youtube_ad_url;

DELETE FROM public.videos WHERE video_type = 'youtube' OR video_url ILIKE '%youtube%' OR video_url ILIKE '%youtu.be%';

CREATE TABLE IF NOT EXISTS public.likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, user_id)
);
CREATE INDEX IF NOT EXISTS likes_event_id_idx ON public.likes(event_id);
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Likes viewable by everyone" ON public.likes;
CREATE POLICY "Likes viewable by everyone" ON public.likes FOR SELECT USING (true);
DROP POLICY IF EXISTS "Users can like" ON public.likes;
CREATE POLICY "Users can like" ON public.likes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can unlike" ON public.likes;
CREATE POLICY "Users can unlike" ON public.likes FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE VIEW public.events_with_counts AS
SELECT
  e.id, e.user_id, e.title, e.description, e.image_url,
  e.video_url, e.promo_video_url, e.video_file, e.slideshow_data,
  e.ticket_link, e.whatsapp_link, e.latitude, e.longitude,
  e.date, e.end_date, e.time, e.location, e.category, e.price,
  e.is_live, e.is_approved, e.venue_description, e.organizer_email,
  e.created_at, e.updated_at,
  p.full_name AS organizer_name,
  p.avatar_url AS organizer_avatar,
  COALESCE(p.is_verified, false) AS organizer_verified,
  COALESCE((SELECT count(*) FROM public.rsvps r WHERE r.event_id = e.id AND r.status = 'going'), 0)::bigint AS going_count,
  COALESCE((SELECT count(*) FROM public.rsvps r WHERE r.event_id = e.id AND r.status = 'interested'), 0)::bigint AS interested_count,
  COALESCE((SELECT count(*) FROM public.likes l WHERE l.event_id = e.id), 0)::bigint AS likes_count
FROM public.events e
LEFT JOIN public.profiles p ON p.id = e.user_id;

DO $$ BEGIN
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.likes; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.rsvps; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;

INSERT INTO storage.buckets (id, name, public)
VALUES ('event-videos', 'event-videos', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Event videos publicly readable" ON storage.objects;
CREATE POLICY "Event videos publicly readable" ON storage.objects
  FOR SELECT USING (bucket_id = 'event-videos');

DROP POLICY IF EXISTS "Users upload own event videos" ON storage.objects;
CREATE POLICY "Users upload own event videos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'event-videos' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users delete own event videos" ON storage.objects;
CREATE POLICY "Users delete own event videos" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'event-videos' AND auth.uid()::text = (storage.foldername(name))[1]);
