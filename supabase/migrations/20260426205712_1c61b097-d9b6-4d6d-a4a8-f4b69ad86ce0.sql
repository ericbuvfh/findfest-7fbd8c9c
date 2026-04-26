
-- Add ticket link, whatsapp link, and coordinates for location pin
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS ticket_link text,
  ADD COLUMN IF NOT EXISTS whatsapp_link text,
  ADD COLUMN IF NOT EXISTS latitude double precision,
  ADD COLUMN IF NOT EXISTS longitude double precision;

-- Rebuild events_with_counts view with new fields
DROP VIEW IF EXISTS public.events_with_counts;
CREATE VIEW public.events_with_counts
WITH (security_invoker = true)
AS
SELECT
  e.id, e.user_id, e.title, e.description, e.image_url, e.video_url, e.youtube_ad_url,
  e.ticket_link, e.whatsapp_link, e.latitude, e.longitude,
  e.date, e.end_date, e.time, e.location, e.category, e.price, e.is_live, e.is_approved,
  e.venue_description, e.organizer_email,
  e.created_at, e.updated_at,
  p.full_name AS organizer_name,
  p.avatar_url AS organizer_avatar,
  COALESCE(p.is_verified, false) AS organizer_verified,
  COALESCE((SELECT COUNT(*) FROM public.rsvps r WHERE r.event_id = e.id AND r.status = 'going'), 0) AS going_count,
  COALESCE((SELECT COUNT(*) FROM public.rsvps r WHERE r.event_id = e.id AND r.status = 'interested'), 0) AS interested_count
FROM public.events e
LEFT JOIN public.profiles p ON p.id = e.user_id;

-- Enable realtime broadcasting for notifications + events
ALTER TABLE public.notifications REPLICA IDENTITY FULL;
ALTER TABLE public.events REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'notifications'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'events'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.events';
  END IF;
END $$;
