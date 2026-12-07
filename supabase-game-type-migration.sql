-- Colonial Golf Match v7.5.0: explicit game type per match
alter table public.colonial_matches
  add column if not exists game_type text;

-- Preserve the behavior of matches created before v7.5.0.
update public.colonial_matches
set game_type = case when player_count = 5 then 'one_two_plus_three' else 'one_two' end
where game_type is null;
