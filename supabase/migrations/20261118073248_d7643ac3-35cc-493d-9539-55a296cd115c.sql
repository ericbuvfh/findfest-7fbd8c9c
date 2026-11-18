CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- PROFILES
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE,
  full_name text,
  avatar_url text,
  bio text,
  phone text,
  favorite_categories text[] DEFAULT '{}',
  tiktok_url text, youtube_url text, facebook_url text, whatsapp text,
  is_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT (id, username, full_name, avatar_url, bio, favorite_categories, tiktok_url, youtube_url, facebook_url, whatsapp, is_verified, created_at, updated_at) ON public.profiles TO anon;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Profiles viewable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Prevent users from granting themselves the verified badge
CREATE OR REPLACE FUNCTION public.protect_profile_verified()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.role() = 'authenticated' AND NEW.is_verified IS DISTINCT FROM OLD.is_verified THEN
    NEW.is_verified := OLD.is_verified;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_protect_verified BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.protect_profile_verified();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', ''),
    NULLIF(NEW.raw_user_meta_data->>'phone', '')
  ) ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- EVENTS / POSTS
CREATE TABLE public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  description text,
  image_url text,
  video_url text,
  promo_video_url text,
  video_file text,
  slideshow_data jsonb,
  date date NOT NULL DEFAULT CURRENT_DATE,
  end_date date,
  time time NOT NULL DEFAULT '00:00',
  location text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'Community',
  price text DEFAULT 'Free',
  is_live boolean DEFAULT false,
  is_approved boolean DEFAULT true,
  ticket_link text,
  whatsapp_link text,
  latitude double precision,
  longitude double precision,
  venue_description text,
  organizer_email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_events_created ON public.events(created_at DESC);
CREATE INDEX idx_events_ticket_link ON public.events(ticket_link);
GRANT SELECT (id, user_id, title, description, image_url, video_url, promo_video_url, video_file, slideshow_data, date, end_date, time, location, category, price, is_live, is_approved, ticket_link, whatsapp_link, latitude, longitude, venue_description, created_at, updated_at) ON public.events TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO authenticated;
GRANT ALL ON public.events TO service_role;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Events viewable by everyone" ON public.events FOR SELECT USING (true);
CREATE POLICY "Users create own events" ON public.events FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own events" ON public.events FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own events" ON public.events FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER trg_events_updated BEFORE UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.validate_event_date()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.end_date IS NOT NULL AND NEW.end_date < NEW.date THEN
    RAISE EXCEPTION 'Event end date cannot be before start date';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER validate_event_date_trigger BEFORE INSERT OR UPDATE OF date, end_date ON public.events FOR EACH ROW EXECUTE FUNCTION public.validate_event_date();

-- RSVPS
CREATE TABLE public.rsvps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'going' CHECK (status IN ('going','interested','not_going')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, event_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rsvps TO authenticated;
GRANT ALL ON public.rsvps TO service_role;
ALTER TABLE public.rsvps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own RSVPs" ON public.rsvps FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users create own RSVPs" ON public.rsvps FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own RSVPs" ON public.rsvps FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users delete own RSVPs" ON public.rsvps FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- NOTIFICATIONS
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL DEFAULT '',
  event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  is_read boolean DEFAULT false,
  is_pinned boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own notifications" ON public.notifications FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users update own notifications" ON public.notifications FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users delete own notifications" ON public.notifications FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- FAVORITES
CREATE TABLE public.favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'saved' CHECK (type IN ('liked','saved')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, event_id, type)
);
GRANT SELECT, INSERT, DELETE ON public.favorites TO authenticated;
GRANT ALL ON public.favorites TO service_role;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own favorites" ON public.favorites FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users add own favorites" ON public.favorites FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users remove own favorites" ON public.favorites FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- SECURITY QUESTIONS
CREATE TABLE public.security_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  question text NOT NULL,
  answer_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.security_questions TO authenticated;
GRANT ALL ON public.security_questions TO service_role;
ALTER TABLE public.security_questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own security question" ON public.security_questions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own security question" ON public.security_questions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own security question" ON public.security_questions FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- VIDEOS / STORIES
CREATE TABLE public.videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL DEFAULT '',
  description text,
  video_url text NOT NULL,
  video_type text NOT NULL DEFAULT 'upload',
  thumbnail_url text,
  duration_seconds integer,
  file_size_bytes integer,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.videos TO anon;
GRANT SELECT, INSERT, DELETE ON public.videos TO authenticated;
GRANT ALL ON public.videos TO service_role;
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Videos viewable by everyone" ON public.videos FOR SELECT USING (true);
CREATE POLICY "Users create own videos" ON public.videos FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own videos" ON public.videos FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- LIKES
CREATE TABLE public.likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, user_id)
);
CREATE INDEX likes_event_id_idx ON public.likes(event_id);
GRANT SELECT ON public.likes TO anon;
GRANT SELECT, INSERT, DELETE ON public.likes TO authenticated;
GRANT ALL ON public.likes TO service_role;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Likes viewable by everyone" ON public.likes FOR SELECT USING (true);
CREATE POLICY "Users can like" ON public.likes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can unlike" ON public.likes FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- FOLLOWS
CREATE TABLE public.follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL,
  following_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (follower_id, following_id),
  CHECK (follower_id <> following_id)
);
GRANT SELECT ON public.follows TO anon;
GRANT SELECT, INSERT, DELETE ON public.follows TO authenticated;
GRANT ALL ON public.follows TO service_role;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Follows viewable by everyone" ON public.follows FOR SELECT USING (true);
CREATE POLICY "Users can follow" ON public.follows FOR INSERT TO authenticated WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "Users can unfollow" ON public.follows FOR DELETE TO authenticated USING (auth.uid() = follower_id);

-- COMMENTS
CREATE TABLE public.comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  target_id uuid NOT NULL,
  target_kind text NOT NULL CHECK (target_kind IN ('event','video')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_comments_target ON public.comments(target_id, created_at DESC);
GRANT SELECT ON public.comments TO anon;
GRANT SELECT, INSERT, DELETE ON public.comments TO authenticated;
GRANT ALL ON public.comments TO service_role;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Comments viewable by everyone" ON public.comments FOR SELECT USING (true);
CREATE POLICY "Users can comment" ON public.comments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own comments" ON public.comments FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- REPOSTS
CREATE TABLE public.reposts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  target_id uuid NOT NULL,
  target_kind text NOT NULL CHECK (target_kind IN ('event','video')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, target_id)
);
GRANT SELECT ON public.reposts TO anon;
GRANT SELECT, INSERT, DELETE ON public.reposts TO authenticated;
GRANT ALL ON public.reposts TO service_role;
ALTER TABLE public.reposts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reposts viewable by everyone" ON public.reposts FOR SELECT USING (true);
CREATE POLICY "Users can repost" ON public.reposts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can unrepost" ON public.reposts FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- SCRAPED EVENTS (written by backend only, readable by all)
CREATE TABLE public.scraped_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text DEFAULT '',
  date timestamptz,
  location text DEFAULT '',
  image_url text DEFAULT '',
  ticket_link text DEFAULT '',
  source_url text UNIQUE,
  status text NOT NULL DEFAULT 'approved' CHECK (status IN ('pending','approved','rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.scraped_events TO anon, authenticated;
GRANT ALL ON public.scraped_events TO service_role;
ALTER TABLE public.scraped_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read approved scraped events" ON public.scraped_events FOR SELECT USING (status = 'approved');
CREATE TRIGGER trg_scraped_events_updated BEFORE UPDATE ON public.scraped_events FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.scrape_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  query text NOT NULL,
  status text NOT NULL DEFAULT 'running' CHECK (status IN ('running','completed','failed')),
  total_found int DEFAULT 0,
  firecrawl_job_id text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.scrape_jobs TO service_role;
ALTER TABLE public.scrape_jobs ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.instagram_reels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reel_url text NOT NULL UNIQUE,
  thumbnail_url text,
  caption text,
  author text,
  source_url text,
  scraped_query text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.instagram_reels TO anon, authenticated;
GRANT ALL ON public.instagram_reels TO service_role;
ALTER TABLE public.instagram_reels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can read instagram reels" ON public.instagram_reels FOR SELECT USING (true);

-- FEED VIEW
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
  0::bigint AS going_count,
  0::bigint AS interested_count,
  COALESCE((SELECT count(*) FROM public.likes l WHERE l.event_id = e.id), 0)::bigint AS likes_count
FROM public.events e
LEFT JOIN public.profiles p ON p.id = e.user_id;
GRANT SELECT ON public.events_with_counts TO anon, authenticated, service_role;

-- NOTIFY OWNER
CREATE OR REPLACE FUNCTION public.notify_event_owner(_event_id uuid, _type text, _title text, _message text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _owner uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'authentication required'; END IF;
  IF _type NOT IN ('rsvp','comment','like','event') THEN RAISE EXCEPTION 'invalid notification type'; END IF;
  IF length(coalesce(_title,'')) = 0 OR length(_title) > 200 THEN RAISE EXCEPTION 'invalid title'; END IF;
  IF length(coalesce(_message,'')) > 1000 THEN RAISE EXCEPTION 'invalid message'; END IF;
  SELECT user_id INTO _owner FROM public.events WHERE id = _event_id;
  IF _owner IS NULL OR _owner = auth.uid() THEN RETURN; END IF;
  INSERT INTO public.notifications (user_id, event_id, type, title, message) VALUES (_owner, _event_id, _type, _title, _message);
END; $$;
REVOKE ALL ON FUNCTION public.notify_event_owner(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.notify_event_owner(uuid, text, text, text) TO authenticated;

-- REALTIME
ALTER TABLE public.events REPLICA IDENTITY FULL;
ALTER TABLE public.notifications REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.events, public.notifications, public.likes;

-- STORAGE POLICIES (buckets created separately)
CREATE POLICY "Public read app media" ON storage.objects FOR SELECT USING (bucket_id IN ('avatars','event-images','event-videos'));
CREATE POLICY "Users upload own media" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id IN ('avatars','event-images','event-videos') AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users update own media" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id IN ('avatars','event-images','event-videos') AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users delete own media" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id IN ('avatars','event-images','event-videos') AND (storage.foldername(name))[1] = auth.uid()::text);