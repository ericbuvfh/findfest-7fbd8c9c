REVOKE SELECT (organizer_email) ON public.events FROM anon;
REVOKE SELECT (phone) ON public.profiles FROM anon;

DROP POLICY IF EXISTS "Users can update own events" ON public.events;
CREATE POLICY "Users can update own events"
ON public.events
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id AND COALESCE(is_approved, false) = false)
WITH CHECK (auth.uid() = user_id AND COALESCE(is_approved, false) = false);

DROP POLICY IF EXISTS "Authenticated users can view RSVPs" ON public.rsvps;
CREATE POLICY "Users can view own RSVPs"
ON public.rsvps
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own notifications" ON public.notifications;

CREATE OR REPLACE FUNCTION public.notify_event_owner(
  _event_id uuid,
  _type text,
  _title text,
  _message text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _owner uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'authentication required';
  END IF;
  IF _type NOT IN ('rsvp','comment','like','event') THEN
    RAISE EXCEPTION 'invalid notification type';
  END IF;
  IF length(coalesce(_title,'')) = 0 OR length(_title) > 200 THEN
    RAISE EXCEPTION 'invalid title';
  END IF;
  IF length(coalesce(_message,'')) > 1000 THEN
    RAISE EXCEPTION 'invalid message';
  END IF;

  SELECT user_id INTO _owner FROM public.events WHERE id = _event_id;
  IF _owner IS NULL THEN
    RAISE EXCEPTION 'event not found';
  END IF;

  IF _owner = auth.uid() THEN
    RETURN;
  END IF;

  INSERT INTO public.notifications (user_id, event_id, type, title, message)
  VALUES (_owner, _event_id, _type, _title, _message);
END;
$$;

REVOKE ALL ON FUNCTION public.notify_event_owner(uuid, text, text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.notify_event_owner(uuid, text, text, text) TO authenticated;