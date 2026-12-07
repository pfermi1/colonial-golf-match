-- Colonial Golf Match v7.6.0. Run on the existing v7.5.0 database before deployment.
begin;

alter table public.colonial_matches add column if not exists quota_config jsonb;
-- Keep both original ranges for Ball games. Only Quota matches use the expanded ranges.
alter table public.colonial_matches drop constraint if exists colonial_matches_player_count_check;
alter table public.colonial_matches drop constraint if exists colonial_matches_team_count_check;
alter table public.colonial_matches
  add constraint colonial_matches_player_count_check check (
    case when game_type = 'quota' then player_count between 1 and 5 else player_count in (4, 5) end
  ),
  add constraint colonial_matches_team_count_check check (
    case when game_type = 'quota' then team_count between 1 and 60 else team_count between 2 and 6 end
  );

create table if not exists public.colonial_quota_rosters (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  golfers jsonb not null default '[]'::jsonb,
  revision integer not null default 0
);
alter table public.colonial_quota_rosters enable row level security;
revoke all on public.colonial_quota_rosters from public, anon, authenticated;
grant select, insert, update on public.colonial_quota_rosters to service_role;

-- Create the match and all of its assigned scoring groups in a single transaction.
create or replace function public.colonial_create_quota(
  match_code text, owner_hash text, config jsonb
) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  new_match public.colonial_matches;
begin
  insert into public.colonial_matches (code, player_count, team_count, game_type, status, cancel_token_hash, quota_config)
  values (
    match_code,
    (select max(jsonb_array_length(g.players)) from jsonb_array_elements(config->'teams') as g(players)),
    jsonb_array_length(config->'teams'), 'quota', 'live', owner_hash, config
  )
  returning * into new_match;

  insert into public.colonial_teams (match_id, slot_number, team_name, player_names, scores)
  select new_match.id, g.slot::integer, g.players->0->>'name',
    (select jsonb_agg(p.player->'name' order by p.position)
      from jsonb_array_elements(g.players) with ordinality as p(player, position)),
    (select jsonb_agg(to_jsonb(array_fill(null::integer, array[18])))
      from jsonb_array_elements(g.players))
  from jsonb_array_elements(config->'teams') with ordinality as g(players, slot);

  return jsonb_build_object('match', to_jsonb(new_match), 'teams', (
    select jsonb_agg(to_jsonb(t) order by t.slot_number) from public.colonial_teams t where t.match_id = new_match.id
  ));
end;
$$;

-- Serialize Quota claims, score writes, confirmations and removals for each match.
create or replace function public.colonial_change_quota(
  match_id_arg uuid, action_arg text, token_hash_arg text, team_id_arg uuid default null,
  slot_arg integer default null, scores_arg jsonb default null, hole_arg integer default null,
  revision_arg timestamptz default null
) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  target public.colonial_matches;
  team public.colonial_teams;
begin
  select * into target from public.colonial_matches
    where id = match_id_arg and game_type = 'quota' for update;
  if not found then
    return jsonb_build_object('status', 404, 'error', 'Match code not found.');
  end if;

  if action_arg in ('cancel', 'delete') then
    if target.cancel_token_hash is distinct from token_hash_arg then
      return jsonb_build_object('status', 403, 'error', 'Only the match creator can remove this match.');
    end if;
    if (action_arg = 'delete') is distinct from (target.status = 'completed') then
      return jsonb_build_object('status', 409, 'error', 'The round status changed. Refresh and try again.');
    end if;
    delete from public.colonial_matches where id = target.id;
    return jsonb_build_object('ok', true);
  end if;

  if action_arg = 'claim' then
    update public.colonial_teams set captain_token_hash = token_hash_arg, updated_at = clock_timestamp()
      where match_id = target.id and slot_number = slot_arg and captain_token_hash is null
      returning * into team;
    if not found then
      if not exists(select 1 from public.colonial_teams where match_id = target.id and captain_token_hash is null) then
        return jsonb_build_object('status', 409, 'error', 'All teams have been claimed for Match ' || target.code || '.');
      end if;
      return jsonb_build_object('status', 409, 'error', 'That scoring group has already been claimed.');
    end if;
  elsif action_arg in ('update', 'confirm') then
    select * into team from public.colonial_teams where id = team_id_arg and match_id = target.id;
    if not found or team.captain_token_hash is distinct from token_hash_arg then
      return jsonb_build_object('status', 403, 'error', 'Only this scorekeeper can change these scores.');
    end if;
    if team.confirmed then
      return jsonb_build_object('status', 409, 'error', 'This team card is already confirmed and locked.');
    end if;
    if team.updated_at is distinct from revision_arg then
      return jsonb_build_object('status', 409, 'error', 'This scorecard changed elsewhere. Reload the saved scores before editing.');
    end if;

    update public.colonial_teams set scores = scores_arg, current_hole = hole_arg,
      updated_at = clock_timestamp(), confirmed = (action_arg = 'confirm'),
      verified = (action_arg = 'confirm'),
      confirmed_at = case when action_arg = 'confirm' then clock_timestamp() else null end
      where id = team.id returning * into team;
    if action_arg = 'confirm' and not exists (
      select 1 from public.colonial_teams where match_id = target.id and not confirmed
    ) then
      update public.colonial_matches set status = 'completed' where id = target.id returning * into target;
    end if;
  else
    return jsonb_build_object('status', 400, 'error', 'Unknown Quota action.');
  end if;
  return jsonb_build_object('team', to_jsonb(team), 'match', to_jsonb(target));
end;
$$;

revoke all on function public.colonial_create_quota(text, text, jsonb) from public, anon, authenticated;
revoke all on function public.colonial_change_quota(uuid, text, text, uuid, integer, jsonb, integer, timestamptz) from public, anon, authenticated;
grant execute on function public.colonial_create_quota(text, text, jsonb) to service_role;
grant execute on function public.colonial_change_quota(uuid, text, text, uuid, integer, jsonb, integer, timestamptz) to service_role;

commit;
