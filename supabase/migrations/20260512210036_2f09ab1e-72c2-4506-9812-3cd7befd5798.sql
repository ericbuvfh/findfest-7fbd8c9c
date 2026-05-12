
-- 1) Harden notify_event_owner: only authenticated role may execute
REVOKE ALL ON FUNCTION public.notify_event_owner(uuid, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.notify_event_owner(uuid, text, text, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.notify_event_owner(uuid, text, text, text) TO authenticated;

-- 2) Prevent posting events with a start date in the past
CREATE OR REPLACE FUNCTION public.validate_event_date()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.date IS NULL THEN
    RAISE EXCEPTION 'Event date is required';
  END IF;
  IF NEW.date < CURRENT_DATE THEN
    RAISE EXCEPTION 'Event start date cannot be in the past';
  END IF;
  IF NEW.end_date IS NOT NULL AND NEW.end_date < NEW.date THEN
    RAISE EXCEPTION 'Event end date cannot be before start date';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_event_date_trigger ON public.events;
CREATE TRIGGER validate_event_date_trigger
BEFORE INSERT OR UPDATE OF date, end_date ON public.events
FOR EACH ROW EXECUTE FUNCTION public.validate_event_date();
