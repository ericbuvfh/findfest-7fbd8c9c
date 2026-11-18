DROP POLICY IF EXISTS "Follows viewable by everyone" ON public.follows;
CREATE POLICY "Users view own follows" ON public.follows FOR SELECT TO authenticated USING (auth.uid() = follower_id);
REVOKE SELECT ON public.follows FROM anon;

DROP POLICY IF EXISTS "Likes viewable by everyone" ON public.likes;
CREATE POLICY "Users view own likes" ON public.likes FOR SELECT TO authenticated USING (auth.uid() = user_id);
REVOKE SELECT ON public.likes FROM anon;

DROP POLICY IF EXISTS "Reposts viewable by everyone" ON public.reposts;
CREATE POLICY "Users view own reposts" ON public.reposts FOR SELECT TO authenticated USING (auth.uid() = user_id);
REVOKE SELECT ON public.reposts FROM anon;

DROP POLICY IF EXISTS "Profiles viewable by everyone" ON public.profiles;
CREATE POLICY "Users view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
REVOKE SELECT ON public.profiles FROM anon;

DROP POLICY IF EXISTS "Comments viewable by everyone" ON public.comments;
CREATE POLICY "Users view own comments" ON public.comments FOR SELECT TO authenticated USING (auth.uid() = user_id);
REVOKE SELECT ON public.comments FROM anon;

DROP POLICY IF EXISTS "Public read app media" ON storage.objects;
CREATE POLICY "Users read own app media" ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id IN ('avatars', 'event-images', 'event-videos')
  AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
);