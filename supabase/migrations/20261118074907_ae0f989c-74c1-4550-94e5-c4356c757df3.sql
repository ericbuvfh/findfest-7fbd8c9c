REVOKE EXECUTE ON FUNCTION public.notify_event_owner(uuid, text, text, text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.notify_event_owner(uuid, text, text, text) TO authenticated;
GRANT ALL ON public.scrape_jobs TO service_role;
REVOKE ALL ON public.scrape_jobs FROM anon, authenticated;
CREATE POLICY "Service role manages scrape jobs" ON public.scrape_jobs FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE INDEX IF NOT EXISTS idx_events_user_id ON public.events(user_id);
CREATE INDEX IF NOT EXISTS idx_favorites_event_id ON public.favorites(event_id);
CREATE INDEX IF NOT EXISTS idx_notifications_event_id ON public.notifications(event_id);
CREATE INDEX IF NOT EXISTS idx_rsvps_event_id ON public.rsvps(event_id);