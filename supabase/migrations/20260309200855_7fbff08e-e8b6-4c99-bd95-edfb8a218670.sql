ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS tiktok_url text,
  ADD COLUMN IF NOT EXISTS youtube_url text,
  ADD COLUMN IF NOT EXISTS facebook_url text,
  ADD COLUMN IF NOT EXISTS whatsapp text;

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS venue_description text,
  ADD COLUMN IF NOT EXISTS organizer_email text;