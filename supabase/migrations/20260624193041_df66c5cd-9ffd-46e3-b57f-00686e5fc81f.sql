
CREATE TABLE IF NOT EXISTS public.instagram_reels (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  reel_url TEXT NOT NULL UNIQUE,
  thumbnail_url TEXT,
  caption TEXT,
  author TEXT,
  source_url TEXT,
  scraped_query TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.instagram_reels TO anon, authenticated;
GRANT ALL ON public.instagram_reels TO service_role;

ALTER TABLE public.instagram_reels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read instagram reels"
  ON public.instagram_reels FOR SELECT
  USING (true);

-- Auto-approve scraped events so they show on the homepage
CREATE OR REPLACE FUNCTION public.auto_approve_scraped_event()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.status IS NULL OR NEW.status = 'pending' THEN
    NEW.status := 'approved';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_auto_approve_scraped_event ON public.scraped_events;
CREATE TRIGGER trg_auto_approve_scraped_event
  BEFORE INSERT ON public.scraped_events
  FOR EACH ROW EXECUTE FUNCTION public.auto_approve_scraped_event();

UPDATE public.scraped_events SET status = 'approved' WHERE status = 'pending';
