DROP POLICY IF EXISTS "Public can read instagram reels" ON public.instagram_reels;
REVOKE SELECT ON public.instagram_reels FROM anon;
REVOKE SELECT ON public.instagram_reels FROM PUBLIC;
GRANT SELECT ON public.instagram_reels TO authenticated;
GRANT ALL ON public.instagram_reels TO service_role;
CREATE POLICY "Signed-in users can read instagram reels"
  ON public.instagram_reels
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);