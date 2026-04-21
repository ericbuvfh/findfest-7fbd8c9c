-- Drop comments table (event commenting removed)
DROP TABLE IF EXISTS public.comments CASCADE;

-- Add a video_url column to events for embedded YouTube playback on home feed
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS video_url text;

-- Clear all existing seeded/demo events and dependent rows
DELETE FROM public.rsvps;
DELETE FROM public.favorites WHERE type IN ('saved', 'liked');
DELETE FROM public.notifications WHERE event_id IS NOT NULL;
DELETE FROM public.events;