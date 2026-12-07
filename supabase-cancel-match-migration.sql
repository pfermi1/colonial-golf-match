-- Colonial Golf Match v7.4.1 cancel-match migration
-- Run this ONCE in Supabase SQL Editor before deploying v7.4.1.

alter table public.colonial_matches
  add column if not exists cancel_token_hash text;
