const crypto = require('crypto');
const quota = require('../lib/quota-api')({ sb, reply, hashToken, publicTeam, publicMatch });

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

exports.handler = async function(event) {
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Method not allowed.' });
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return reply(500, { error: 'Shared matches are not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Netlify.' });
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const action = String(body.action || '');

    if (['roster-create', 'roster-read', 'roster-write'].includes(action)) return await quota.roster(action, body);
    if (action === 'create' && body.gameType === 'quota') return await quota.create(body);
    if (action === 'create') return await createMatch(body);
    if (action === 'state') return await getState(body);
    if (action === 'claim') return await claimTeam(body);
    if (action === 'update') return await updateTeam(body, false);
    if (action === 'confirm') return await updateTeam(body, true);
    if (action === 'cancel') return await cancelMatch(body);
    if (action === 'delete') return await deleteCompletedMatch(body);

    return reply(400, { error: 'Unknown shared-match action.' });
  } catch (error) {
    console.error('shared-match error', error);
    return reply(500, { error: error?.message || 'Shared match request failed.' });
  }
};

async function createMatch(body) {
  const playerCount = Number(body.playerCount);
  const teamCount = Number(body.teamCount);
  const requestedGameType = String(body.gameType || '');
  const gameType = requestedGameType === 'one_two_plus_three' ? 'one_two_plus_three' : 'one_two';
  if (![4, 5].includes(playerCount)) return reply(400, { error: 'Player count must be 4 or 5.' });
  if (!Number.isInteger(teamCount) || teamCount < 2 || teamCount > 6) return reply(400, { error: 'Team count must be 2-6.' });
  if (playerCount !== 5 && gameType === 'one_two_plus_three') return reply(400, { error: '1 / 2+3 Ball requires 5 players per team.' });

  const ownerToken = crypto.randomBytes(24).toString('hex');
  const ownerHash = hashToken(ownerToken);
  let match = null;
  for (let attempt = 0; attempt < 12 && !match; attempt++) {
    const code = String(crypto.randomInt(1000, 10000));
    const result = await sb('/rest/v1/colonial_matches', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: [{ code, player_count: playerCount, team_count: teamCount, game_type: gameType, status: 'live', cancel_token_hash: ownerHash }]
    }, true);
    if (result.ok && Array.isArray(result.data) && result.data[0]) match = result.data[0];
    else if (result.status !== 409) throw new Error(result.error || 'Could not create match.');
  }
  if (!match) return reply(500, { error: 'Could not generate a unique match code. Try again.' });

  const teams = Array.from({ length: teamCount }, (_, i) => ({
    match_id: match.id,
    slot_number: i + 1,
    team_name: null,
    player_names: [],
    scores: [],
    current_hole: 0,
    confirmed: false,
    verified: false
  }));
  const inserted = await sb('/rest/v1/colonial_teams', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: teams
  }, true);
  if (!inserted.ok) throw new Error(inserted.error || 'Could not create team slots.');

  return reply(200, { ...(await stateForMatch(match)), ownerToken });
}

async function getState(body) {
  const code = String(body.code || '').trim();
  if (!/^\d{4}$/.test(code)) return reply(400, { error: 'Enter the 4-digit match code.' });
  const match = await findMatch(code);
  if (!match) return reply(404, { error: 'Match code not found.' });
  const teams = await loadTeams(match);
  const captainIds = authorizedTeamIds(teams, body.captains);
  if (match.game_type === 'quota') {
    const ownerAuthorized = body.ownerToken && match.cancel_token_hash === hashToken(body.ownerToken);
    if (teams.length && teams.every(team => team.captain_token_hash) && !ownerAuthorized && !captainIds.size) {
      return reply(403, { error: `All teams have been claimed for Match ${code}.` });
    }
  }
  return reply(200, sharedStateForTeams(match, teams, captainIds));
}

async function claimTeam(body) {
  const code = String(body.code || '').trim();
  const slotNumber = Number(body.slotNumber);
  const teamName = cleanName(body.teamName);
  const playerNames = Array.isArray(body.playerNames) ? body.playerNames.map(cleanName) : [];
  const match = await findMatch(code);
  if (!match) return reply(404, { error: 'Match code not found.' });
  if (!Number.isInteger(slotNumber) || slotNumber < 1 || slotNumber > match.team_count) return reply(400, { error: 'Invalid team slot.' });
  if (match.game_type === 'quota') return await quota.claim(match, slotNumber);
  if (!teamName) return reply(400, { error: 'Enter a team name.' });
  if (playerNames.length !== match.player_count || playerNames.some(n => !n)) return reply(400, { error: `Enter exactly ${match.player_count} player names.` });

  const token = crypto.randomBytes(24).toString('hex');
  const hash = hashToken(token);
  const initialScores = playerNames.map(() => Array(18).fill(null));
  const path = `/rest/v1/colonial_teams?match_id=eq.${encodeURIComponent(match.id)}&slot_number=eq.${slotNumber}&captain_token_hash=is.null`;
  const result = await sb(path, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: { team_name: teamName, player_names: playerNames, scores: initialScores, current_hole: 0, captain_token_hash: hash, updated_at: new Date().toISOString() }
  }, true);
  if (!result.ok) throw new Error(result.error || 'Could not claim team.');
  if (!Array.isArray(result.data) || !result.data[0]) return reply(409, { error: 'That team slot has already been claimed.' });

  return reply(200, { team: publicTeam(result.data[0]), captainToken: token, match: publicMatch(match) });
}

async function updateTeam(body, confirm) {
  const code = String(body.code || '').trim();
  const teamId = String(body.teamId || '');
  const captainToken = String(body.captainToken || '');
  if (!teamId || !captainToken) return reply(401, { error: 'Captain authorization is missing.' });

  const match = await findMatch(code);
  if (!match) return reply(404, { error: 'Match code not found.' });
  if (match.game_type === 'quota') return await quota.update(match, body, confirm);
  const teamResult = await sb(`/rest/v1/colonial_teams?id=eq.${encodeURIComponent(teamId)}&match_id=eq.${encodeURIComponent(match.id)}&select=*`, {}, true);
  const team = teamResult.ok && Array.isArray(teamResult.data) ? teamResult.data[0] : null;
  if (!team || team.captain_token_hash !== hashToken(captainToken)) return reply(403, { error: 'Only this team captain can change these scores.' });
  if (team.confirmed) return reply(409, { error: 'This team card is already confirmed and locked.' });

  const scores = normalizeScores(body.scores, match.player_count);
  if (!scores) return reply(400, { error: 'Scores are invalid.' });
  const currentHole = clamp(Number(body.currentHole) || 0, 0, 17);

  if (confirm && scores.some(row => row.some(v => v === null))) {
    return reply(400, { error: 'All 18 holes must be complete before confirmation.' });
  }

  const patch = {
    scores,
    current_hole: currentHole,
    updated_at: new Date().toISOString()
  };
  if (confirm) {
    patch.confirmed = true;
    patch.verified = Boolean(body.verified);
    patch.confirmed_at = new Date().toISOString();
  }

  const updated = await sb(`/rest/v1/colonial_teams?id=eq.${encodeURIComponent(team.id)}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: patch
  }, true);
  if (!updated.ok) throw new Error(updated.error || 'Could not save team scores.');

  return reply(200, { team: publicTeam(updated.data[0]), state: await stateForMatch(match, new Set([team.id])) });
}

async function cancelMatch(body) {
  const code = String(body.code || '').trim();
  const ownerToken = String(body.ownerToken || '');
  if (!/^\d{4}$/.test(code)) return reply(400, { error: 'Enter the 4-digit match code.' });
  if (!ownerToken) return reply(401, { error: 'Only the phone that created this match can cancel it.' });

  const match = await findMatch(code);
  if (!match) return reply(404, { error: 'Match code not found.' });
  if (!match.cancel_token_hash || match.cancel_token_hash !== hashToken(ownerToken)) {
    return reply(403, { error: 'Only the phone that created this match can cancel it.' });
  }

  if (match.game_type === 'quota') return await quota.remove(match, 'cancel', ownerToken);
  const teamsResult = await sb(`/rest/v1/colonial_teams?match_id=eq.${encodeURIComponent(match.id)}&select=confirmed`, {}, true);
  if (!teamsResult.ok) throw new Error(teamsResult.error || 'Could not check match status.');
  const teams = Array.isArray(teamsResult.data) ? teamsResult.data : [];
  if (teams.length && teams.every(team => Boolean(team.confirmed))) {
    return reply(409, { error: 'Completed matches cannot be canceled.' });
  }

  const deletedTeams = await sb(`/rest/v1/colonial_teams?match_id=eq.${encodeURIComponent(match.id)}`, { method: 'DELETE' }, true);
  if (!deletedTeams.ok) throw new Error(deletedTeams.error || 'Could not remove team scores.');
  const deletedMatch = await sb(`/rest/v1/colonial_matches?id=eq.${encodeURIComponent(match.id)}`, { method: 'DELETE' }, true);
  if (!deletedMatch.ok) throw new Error(deletedMatch.error || 'Could not cancel match.');

  return reply(200, { canceled: true, code });
}


async function deleteCompletedMatch(body) {
  const code = String(body.code || '').trim();
  const ownerToken = String(body.ownerToken || '');
  if (!/^\d{4}$/.test(code)) return reply(400, { error: 'Enter the 4-digit match code.' });
  if (!ownerToken) return reply(401, { error: 'Only the phone that created this match can delete it.' });

  const match = await findMatch(code);
  if (!match) return reply(404, { error: 'Match code not found.' });
  if (!match.cancel_token_hash || match.cancel_token_hash !== hashToken(ownerToken)) {
    return reply(403, { error: 'Only the phone that created this match can delete it.' });
  }

  if (match.game_type === 'quota') return await quota.remove(match, 'delete', ownerToken);
  const teamsResult = await sb(`/rest/v1/colonial_teams?match_id=eq.${encodeURIComponent(match.id)}&select=confirmed`, {}, true);
  if (!teamsResult.ok) throw new Error(teamsResult.error || 'Could not check match status.');
  const teams = Array.isArray(teamsResult.data) ? teamsResult.data : [];
  if (!teams.length || !teams.every(team => Boolean(team.confirmed))) {
    return reply(409, { error: 'This match is not complete. Use Cancel unfinished match instead.' });
  }

  const deletedTeams = await sb(`/rest/v1/colonial_teams?match_id=eq.${encodeURIComponent(match.id)}`, { method: 'DELETE' }, true);
  if (!deletedTeams.ok) throw new Error(deletedTeams.error || 'Could not remove team scores.');
  const deletedMatch = await sb(`/rest/v1/colonial_matches?id=eq.${encodeURIComponent(match.id)}`, { method: 'DELETE' }, true);
  if (!deletedMatch.ok) throw new Error(deletedMatch.error || 'Could not delete match.');

  return reply(200, { deleted: true, code });
}

async function findMatch(code) {
  const result = await sb(`/rest/v1/colonial_matches?code=eq.${encodeURIComponent(code)}&select=*`, {}, true);
  if (!result.ok) throw new Error(result.error || 'Could not load match.');
  return Array.isArray(result.data) ? result.data[0] || null : null;
}

async function stateForMatch(match, captainIds = new Set()) {
  return sharedStateForTeams(match, await loadTeams(match), captainIds);
}

function authorizedTeamIds(teams, captains) {
  return new Set(teams.filter(team => {
    const token = captains?.[team.id];
    return typeof token === 'string' && team.captain_token_hash === hashToken(token);
  }).map(team => team.id));
}

function sharedStateForTeams(match, teams, captainIds) {
  const holes = Array.from({ length: 18 }, (_, hole) => hole);
  const allClaimed = teams.length === match.team_count && teams.every(team => team.captain_token_hash);
  const maxScore = match.game_type === 'quota' ? 999 : 7;
  const sharedHoles = allClaimed ? holes.filter(hole => teams.every(team => {
    const playerCount = match.game_type === 'quota'
      ? match.quota_config?.teams?.[team.slot_number - 1]?.length : match.player_count;
    return playerCount > 0 && Array.isArray(team.scores) && team.scores.length === playerCount && team.scores.every(row => {
      const score = Number(row?.[hole]);
      return Number.isSafeInteger(score) && score >= 1 && score <= maxScore;
    });
  })) : [];
  const complete = teams.length === match.team_count && teams.every(team => team.confirmed);
  const visible = new Set(sharedHoles);
  return {
    match: publicMatch(match),
    sharedHoles,
    teams: teams.map(team => {
      const card = publicTeam(team);
      if (complete || captainIds.has(team.id)) return card;
      return {
        ...card,
        scores: card.scores.map(row => holes.map(hole => visible.has(hole) ? row?.[hole] ?? null : null)),
        currentHole: 0
      };
    })
  };
}

async function loadTeams(match) {
  const teamsResult = await sb(`/rest/v1/colonial_teams?match_id=eq.${encodeURIComponent(match.id)}&select=*&order=slot_number.asc`, {}, true);
  if (!teamsResult.ok) throw new Error(teamsResult.error || 'Could not load teams.');
  return teamsResult.data || [];
}

function publicMatch(match) {
  return {
    id: match.id,
    code: match.code,
    playerCount: match.player_count,
    teamCount: match.team_count,
    gameType: match.game_type || (Number(match.player_count) === 5 ? 'one_two_plus_three' : 'one_two'),
    ...(match.game_type === 'quota' ? { quota: match.quota_config } : {}),
    status: match.status,
    createdAt: match.created_at
  };
}

function publicTeam(team) {
  return {
    id: team.id,
    slotNumber: team.slot_number,
    claimed: Boolean(team.captain_token_hash),
    teamName: team.team_name || '',
    playerNames: Array.isArray(team.player_names) ? team.player_names : [],
    scores: Array.isArray(team.scores) ? team.scores : [],
    currentHole: Number(team.current_hole) || 0,
    confirmed: Boolean(team.confirmed),
    verified: Boolean(team.verified),
    confirmedAt: team.confirmed_at || null,
    updatedAt: team.updated_at || null
  };
}

function normalizeScores(value, playerCount) {
  if (!Array.isArray(value) || value.length !== playerCount) return null;
  const result = [];
  for (const row of value) {
    if (!Array.isArray(row) || row.length !== 18) return null;
    const cleaned = row.map(v => {
      if (v === null || v === '' || v === undefined) return null;
      const n = Number(v);
      return Number.isInteger(n) && n >= 1 && n <= 7 ? n : NaN;
    });
    if (cleaned.some(Number.isNaN)) return null;
    result.push(cleaned);
  }
  return result;
}

function cleanName(v) { return String(v || '').trim().slice(0, 40); }
function hashToken(v) { return crypto.createHash('sha256').update(String(v)).digest('hex'); }
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

async function sb(path, options = {}, raw = false) {
  const response = await fetch(`${SUPABASE_URL}${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body)
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  const error = response.ok ? null : (data?.message || data?.hint || data?.details || text || `Supabase ${response.status}`);
  return raw ? { ok: response.ok, status: response.status, data, error } : data;
}

function reply(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    body: JSON.stringify(body)
  };
}
