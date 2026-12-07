ALTER TABLE public.exhibition_spaces
  ADD COLUMN IF NOT EXISTS look jsonb;
