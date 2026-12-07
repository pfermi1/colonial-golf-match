const crypto = require('node:crypto');
const quota = require('../../quota.js');

module.exports = function quotaApi({ sb, reply, hashToken, publicTeam, publicMatch }) {
  async function create(body) {
    let config;
    try {
      config = quota.configuration(body.quota);
    } catch (error) {
      return reply(400, { error: error.message });
    }
    const ownerToken = crypto.randomBytes(24).toString('hex');
    for (let attempt = 0; attempt < 12; attempt++) {
      const result = await sb('/rest/v1/rpc/colonial_create_quota', {
        method: 'POST',
        body: { match_code: String(crypto.randomInt(1000, 10000)), owner_hash: hashToken(ownerToken), config }
      }, true);
      if (result.ok) {
        const { match, teams } = result.data;
        return reply(200, { match: publicMatch(match), teams: teams.map(publicTeam), ownerToken });
      }
      if (result.data?.code !== '23505') throw new Error('Could not create the Quota match. Check the Quota database migration.');
    }
    return reply(503, { error: 'Could not find an available match code. Try again.' });
  }

  async function change(match, action, token, args = {}) {
    const result = await sb('/rest/v1/rpc/colonial_change_quota', {
      method: 'POST',
      body: { match_id_arg: match.id, action_arg: action, token_hash_arg: hashToken(token), ...args }
    }, true);
    if (!result.ok) throw new Error('Could not update the Quota match.');
    return result.data;
  }

  async function claim(match, slot) {
    const captainToken = crypto.randomBytes(24).toString('hex');
    const result = await change(match, 'claim', captainToken, { slot_arg: slot });
    return result.error ? reply(result.status, { error: result.error }) :
      reply(200, { team: publicTeam(result.team), captainToken, match: publicMatch(result.match) });
  }

  async function update(match, body, confirm) {
    if (confirm && body.verified !== true) return reply(400, { error: 'Verify the scorecard before confirming.' });
    const slot = Number(body.slotNumber);
    const count = match.quota_config?.teams?.[slot - 1]?.length;
    if (!Number.isInteger(slot) || !count ||
        !/^[0-9a-f-]{36}$/i.test(String(body.teamId)) ||
        typeof body.revision !== 'string' || !Number.isFinite(Date.parse(body.revision)) ||
        !Number.isInteger(body.currentHole) || body.currentHole < 0 || body.currentHole > 17 ||
        !Array.isArray(body.scores) || body.scores.length !== count ||
        body.scores.some(row => !Array.isArray(row) || row.length !== 18 ||
          row.some(score => score === null ? confirm : !Number.isSafeInteger(score) || score < 1 || score > 999))) {
      return reply(400, { error: confirm ? 'Review all 18 holes before confirming.' : 'Enter scores from 1 to 999 or leave the hole blank.' });
    }
    // Verify that the submitted slot belongs to this team before using its roster size.
    const teamLookup = await sb(`/rest/v1/colonial_teams?match_id=eq.${match.id}&slot_number=eq.${slot}&select=id`, {}, true);
    if (!teamLookup.ok) throw new Error('Could not load the scoring group.');
    if (teamLookup.data?.[0]?.id !== body.teamId) return reply(403, { error: 'Invalid scoring group.' });
    const result = await change(match, confirm ? 'confirm' : 'update', body.captainToken, {
      team_id_arg: body.teamId, scores_arg: body.scores, hole_arg: body.currentHole, revision_arg: body.revision
    });
    return result.error ? reply(result.status, { error: result.error }) :
      reply(200, { team: publicTeam(result.team), match: publicMatch(result.match) });
  }

  async function remove(match, action, token) {
    const result = await change(match, action, token);
    return result.error ? reply(result.status, { error: result.error }) :
      reply(200, { [action === 'delete' ? 'deleted' : 'canceled']: true, code: match.code });
  }

  async function roster(action, body) {
    const resource = '/rest/v1/colonial_quota_rosters';
    const headers = { Prefer: 'return=representation' };
    if (action === 'roster-create') {
      const token = crypto.randomBytes(24).toString('hex');
      const result = await sb(resource, { method: 'POST', headers, body: { token_hash: hashToken(token) } }, true);
      if (!result.ok) throw new Error('Could not create a saved roster. Check the Quota database migration.');
      return reply(200, { token, id: result.data[0].id, golfers: [], revision: 0 });
    }

    const token = String(body.token || '').trim().toLowerCase();
    if (!/^[a-f\d]{48}$/.test(token)) return reply(400, { error: 'Enter your group’s 48-character roster key.' });
    const path = `${resource}?token_hash=eq.${hashToken(token)}&select=id,golfers,revision`;
    if (action === 'roster-read') {
      const result = await sb(path, {}, true);
      if (!result.ok) throw new Error('Could not load the saved roster.');
      if (!result.data?.length) return reply(404, { error: 'Roster key not found.' });
      return reply(200, result.data[0]);
    }

    if (!Number.isInteger(body.revision) || body.revision < 0 || body.revision >= 2147483647 ||
        !Array.isArray(body.golfers) || body.golfers.length > 300) {
      return reply(400, { error: 'A saved roster can contain up to 300 golfers.' });
    }

    let golfers;
    try {
      golfers = body.golfers.map(p => quota.golfer(p));
    } catch (error) {
      return reply(400, { error: error.message });
    }
    if (new Set(golfers.map(p => p.id)).size !== golfers.length ||
        new Set(golfers.map(p => p.name.toLowerCase())).size !== golfers.length) {
      return reply(400, { error: 'Each saved golfer needs a distinct name. Add a last initial for players who share a name.' });
    }
    const result = await sb(`${path}&revision=eq.${body.revision}`, {
      method: 'PATCH', headers, body: { golfers, revision: body.revision + 1 }
    }, true);
    if (!result.ok) throw new Error('Could not save the roster.');
    if (!result.data?.length) return reply(409, { error: 'The roster changed on another device or the key is invalid. Reload the roster and try again.' });
    return reply(200, result.data[0]);
  }

  return { create, claim, update, remove, roster };
};
