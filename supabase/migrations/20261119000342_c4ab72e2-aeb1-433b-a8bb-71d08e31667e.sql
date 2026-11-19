CREATE OR REPLACE FUNCTION public.post_author(_id uuid)
RETURNS TABLE(full_name text, avatar_url text, is_verified boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.full_name, p.avatar_url, COALESCE(p.is_verified,false) FROM public.profiles p WHERE p.id = _id
$$;
GRANT EXECUTE ON FUNCTION public.post_author(uuid) TO anon, authenticated;

CREATE OR REPLACE VIEW public.events_with_counts WITH (security_invoker = true) AS
SELECT e.id, e.user_id, e.title, e.description, e.image_url, e.video_url, e.promo_video_url, e.video_file,
  e.slideshow_data, e.ticket_link, e.whatsapp_link, e.latitude, e.longitude, e.date, e.end_date, e."time",
  e.location, e.category, e.price, e.is_live, e.is_approved, e.venue_description, e.created_at, e.updated_at,
  a.full_name AS organizer_name, a.avatar_url AS organizer_avatar, COALESCE(a.is_verified,false) AS organizer_verified,
  (0)::bigint AS going_count, (0)::bigint AS interested_count,
  COALESCE((SELECT count(*) FROM likes l WHERE l.event_id = e.id),0)::bigint AS likes_count
FROM events e LEFT JOIN LATERAL public.post_author(e.user_id) a ON true;
GRANT SELECT ON public.events_with_counts TO anon, authenticated;