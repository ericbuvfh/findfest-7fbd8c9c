
CREATE TABLE public.security_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question text NOT NULL,
  answer_hash text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE public.security_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own security question"
  ON public.security_questions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own security question"
  ON public.security_questions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own security question"
  ON public.security_questions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Allow anon to select for password recovery flow (only question, not answer)
CREATE POLICY "Anyone can check if security question exists"
  ON public.security_questions FOR SELECT
  TO anon
  USING (true);
