
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TABLE public.scraped_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text DEFAULT '',
  date timestamptz,
  location text DEFAULT '',
  image_url text DEFAULT '',
  ticket_link text DEFAULT '',
  source_url text UNIQUE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.scraped_events TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.scraped_events TO authenticated;
GRANT ALL ON public.scraped_events TO service_role;

ALTER TABLE public.scraped_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Read approved scraped events" ON public.scraped_events
  FOR SELECT USING (status = 'approved');
CREATE POLICY "Auth read all scraped events" ON public.scraped_events
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth update scraped events" ON public.scraped_events
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth delete scraped events" ON public.scraped_events
  FOR DELETE TO authenticated USING (true);

CREATE TRIGGER trg_scraped_events_updated_at
  BEFORE UPDATE ON public.scraped_events
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.scrape_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  query text NOT NULL,
  status text NOT NULL DEFAULT 'running' CHECK (status IN ('running','completed','failed')),
  total_found int DEFAULT 0,
  firecrawl_job_id text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.scrape_jobs TO authenticated;
GRANT ALL ON public.scrape_jobs TO service_role;

ALTER TABLE public.scrape_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Auth read scrape jobs" ON public.scrape_jobs
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth insert scrape jobs" ON public.scrape_jobs
  FOR INSERT TO authenticated WITH CHECK (true);
