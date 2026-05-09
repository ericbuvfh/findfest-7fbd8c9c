
-- 1. Recreate events_with_counts as security_invoker view, drop organizer_email exposure
DROP VIEW IF EXISTS public.events_with_counts;
CREATE VIEW public.events_with_counts WITH (security_invoker = true) AS
SELECT
  e.id, e.user_id, e.title, e.description, e.image_url,
  e.video_url, e.promo_video_url, e.video_file, e.slideshow_data,
  e.ticket_link, e.whatsapp_link, e.latitude, e.longitude,
  e.date, e.end_date, e.time, e.location, e.category, e.price,
  e.is_live, e.is_approved, e.venue_description,
  e.created_at, e.updated_at,
  p.full_name AS organizer_name,
  p.avatar_url AS organizer_avatar,
  COALESCE(p.is_verified, false) AS organizer_verified,
  COALESCE((SELECT count(*) FROM public.rsvps r WHERE r.event_id = e.id AND r.status = 'going'), 0)::bigint AS going_count,
  COALESCE((SELECT count(*) FROM public.rsvps r WHERE r.event_id = e.id AND r.status = 'interested'), 0)::bigint AS interested_count,
  COALESCE((SELECT count(*) FROM public.likes l WHERE l.event_id = e.id), 0)::bigint AS likes_count
FROM public.events e
LEFT JOIN public.profiles p ON p.id = e.user_id;

GRANT SELECT ON public.events_with_counts TO anon, authenticated;

-- 2. Restrict sensitive columns from anon
REVOKE SELECT (phone) ON public.profiles FROM anon;
REVOKE SELECT (organizer_email) ON public.events FROM anon;

-- 3. Remove anon SELECT on security_questions; recovery uses edge function
DROP POLICY IF EXISTS "Anyone can check if security question exists" ON public.security_questions;

-- 4. Restrict rsvps SELECT to authenticated only
DROP POLICY IF EXISTS "RSVPs are viewable by everyone" ON public.rsvps;
CREATE POLICY "Authenticated users can view RSVPs"
  ON public.rsvps FOR SELECT TO authenticated USING (true);

-- 5. Storage: tighten event-images upload/update to user's own folder
DROP POLICY IF EXISTS "Users can upload event images" ON storage.objects;
CREATE POLICY "Users can upload event images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'event-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can update own event images" ON storage.objects;
CREATE POLICY "Users can update own event images"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'event-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'event-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Add DELETE policy for event-images while we're here
DROP POLICY IF EXISTS "Users can delete own event images" ON storage.objects;
CREATE POLICY "Users can delete own event images"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'event-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 6. Add UPDATE policy for event-videos
DROP POLICY IF EXISTS "Users update own event videos" ON storage.objects;
CREATE POLICY "Users update own event videos"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'event-videos'
    AND auth.uid()::text = (storage.foldername(name))[1]
  )
  WITH CHECK (
    bucket_id = 'event-videos'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- 7. Prevent self-approval of events
DROP POLICY IF EXISTS "Authenticated users can create events" ON public.events;
CREATE POLICY "Authenticated users can create events"
  ON public.events FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND COALESCE(is_approved, false) = false);

DROP POLICY IF EXISTS "Users can update own events" ON public.events;
CREATE POLICY "Users can update own events"
  ON public.events FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND COALESCE(is_approved, false) = false);

-- 8. Revoke public EXECUTE on SECURITY DEFINER maintenance functions
REVOKE EXECUTE ON FUNCTION public.auto_delete_expired_events() FROM PUBLIC, anon, authenticated;
-- handle_new_user is invoked via trigger only; revoke direct execute
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
