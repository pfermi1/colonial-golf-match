-- Colonial Golf Match v7.2 shared-match foundation
-- Run once in Supabase SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.colonial_matches (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  player_count integer not null check (player_count in (4,5)),
  team_count integer not null check (team_count between 2 and 6),
  status text not null default 'live',
  cancel_token_hash text,
  created_at timestamptz not null default now()
);

create table if not exists public.colonial_teams (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.colonial_matches(id) on delete cascade,
  slot_number integer not null,
  team_name text,
  captain_token_hash text,
  player_names jsonb not null default '[]'::jsonb,
  scores jsonb not null default '[]'::jsonb,
  current_hole integer not null default 0,
  confirmed boolean not null default false,
  verified boolean not null default false,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(match_id, slot_number)
);

create index if not exists colonial_teams_match_id_idx on public.colonial_teams(match_id);

-- Browser clients never talk directly to these tables. Netlify functions use the
-- service-role key and expose only the safe shared-match API.
alter table public.colonial_matches enable row level security;
alter table public.colonial_teams enable row level security;
