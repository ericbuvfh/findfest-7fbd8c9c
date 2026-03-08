
-- Fix 1: Drop security definer view and recreate with security_invoker
DROP VIEW IF EXISTS public.events_with_counts;
CREATE VIEW public.events_with_counts WITH (security_invoker = true) AS
SELECT 
  e.*,
  p.full_name AS organizer_name,
  p.avatar_url AS organizer_avatar,
  COALESCE(r.going_count, 0) AS going_count,
  COALESCE(r.interested_count, 0) AS interested_count
FROM public.events e
LEFT JOIN public.profiles p ON e.user_id = p.id
LEFT JOIN (
  SELECT event_id,
    COUNT(*) FILTER (WHERE status = 'going') AS going_count,
    COUNT(*) FILTER (WHERE status = 'interested') AS interested_count
  FROM public.rsvps
  GROUP BY event_id
) r ON e.id = r.event_id;

-- Fix 2: Replace permissive notification insert policy
DROP POLICY "System can create notifications" ON public.notifications;
CREATE POLICY "Users can create own notifications" ON public.notifications FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
