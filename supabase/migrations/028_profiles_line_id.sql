-- Optional Line ID contact channel for creator registration and profile updates.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS line_id text;
