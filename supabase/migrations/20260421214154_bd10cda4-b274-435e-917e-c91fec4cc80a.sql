
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS youtube_ad_url text;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS end_date date;

DELETE FROM public.rsvps;
DELETE FROM public.favorites;
DELETE FROM public.notifications WHERE event_id IS NOT NULL;
DELETE FROM public.events;

DROP VIEW IF EXISTS public.events_with_counts;
CREATE VIEW public.events_with_counts
WITH (security_invoker = true)
AS
SELECT
  e.id, e.user_id, e.title, e.description, e.image_url, e.video_url, e.youtube_ad_url,
  e.date, e.end_date, e.time, e.location, e.category, e.price, e.is_live, e.is_approved,
  e.created_at, e.updated_at,
  p.full_name AS organizer_name,
  p.avatar_url AS organizer_avatar,
  COALESCE(p.is_verified, false) AS organizer_verified,
  COALESCE((SELECT COUNT(*) FROM public.rsvps r WHERE r.event_id = e.id AND r.status = 'going'), 0) AS going_count,
  COALESCE((SELECT COUNT(*) FROM public.rsvps r WHERE r.event_id = e.id AND r.status = 'interested'), 0) AS interested_count
FROM public.events e
LEFT JOIN public.profiles p ON p.id = e.user_id;

CREATE OR REPLACE FUNCTION public.auto_delete_expired_events()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.events
  WHERE COALESCE(end_date, date) + INTERVAL '1 day' < NOW();
END;
$$;

CREATE EXTENSION IF NOT EXISTS pg_cron;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'auto-delete-expired-events') THEN
    PERFORM cron.unschedule('auto-delete-expired-events');
  END IF;
END $$;

SELECT cron.schedule(
  'auto-delete-expired-events',
  '0 * * * *',
  $$SELECT public.auto_delete_expired_events();$$
);
