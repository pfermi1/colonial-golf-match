const assert = require('node:assert/strict');
const test = require('node:test');
const { randomUUID } = require('node:crypto');
const { startBackend } = require('./local-backend');

function makeGolfer(i) {
  return { id: randomUUID(), name: `Player ${i}`, index: i === 1 ? '+2.1' : 8.4, tee: 'Silver' };
}
function setupQuota(sizes, competition) {
  let n = 1;
  return { action: 'create', gameType: 'quota', quota: {
    competition, teams: sizes.map(size => Array.from({ length: size }, () => makeGolfer(n++))), bets: []
  } };
}

test('Real PostgreSQL migration and production function lifecycle', async t => {
  const backend = await startBackend(db => db.exec(`
    insert into public.colonial_matches (code, player_count, team_count, game_type) values ('0111', 5, 2, 'one_two_plus_three');
    insert into public.colonial_teams (match_id, slot_number, player_names, scores, confirmed)
      select id, n, '["Historical"]', '[[4,5]]', true from public.colonial_matches cross join generate_series(1, 2) as n
      where code = '0111';
  `));
  t.after(() => backend.close());
  const api = async (body, status = 200) => {
    const result = await backend.api(body);
    assert.equal(result.status, status, JSON.stringify(result.payload));
    assert.equal(result.headers['Cache-Control'], 'no-store');
    return result.payload;
  };

  await t.test('Preserves historical match data and blocks direct roster/RPC access', async () => {
    const historical = await api({ action: 'state', code: '0111' });
    assert.equal(historical.match.gameType, 'one_two_plus_three');
    assert.deepEqual(historical.teams.map(team => team.scores), [[[4, 5]], [[4, 5]]]);
    assert.ok(historical.teams.every(team => team.confirmed));
    const grants = await backend.db.query(`select
      has_table_privilege('anon', 'colonial_quota_rosters', 'SELECT') as read_anon,
      has_table_privilege('authenticated', 'colonial_quota_rosters', 'UPDATE') as write_user,
      has_function_privilege('authenticated', 'colonial_create_quota(text,text,jsonb)', 'EXECUTE') as execute_user,
      has_function_privilege('anon','colonial_change_quota(uuid,text,text,uuid,integer,jsonb,integer,timestamp with time zone)','EXECUTE') as execute_anon,
      (select relrowsecurity from pg_class where relname = 'colonial_quota_rosters') as rls`);
    assert.deepEqual(grants.rows[0], { read_anon: false, write_user: false, execute_user: false, execute_anon: false, rls: true });
  });

  await t.test('Roster access, revision protection, edits, deletion and independent groups', async () => {
    const a = await api({ action: 'roster-create' });
    const b = await api({ action: 'roster-create' });
    const golfer = makeGolfer(1);
    const saved = await api({ action: 'roster-write', token: a.token, revision: a.revision, golfers: [golfer] });
    assert.equal(saved.golfers[0].quota, 40);
    assert.equal(saved.golfers[0].index, -2.1);
    assert.deepEqual((await api({ action: 'roster-read', token: b.token })).golfers, []);
    await api({ action: 'roster-read', token: 'a'.repeat(48) }, 404);
    await api({ action: 'roster-write', token: a.token, revision: a.revision, golfers: [] }, 409);
    await api({ action: 'roster-write', token: a.token, revision: saved.revision,
      golfers: [golfer, { ...golfer, id: randomUUID() }] }, 400);
    const selected = setupQuota([1], 'individual');
    selected.quota.teams[0][0] = saved.golfers[0];
    const match = await api(selected);
    const edited = await api({ action: 'roster-write', token: a.token, revision: saved.revision,
      golfers: [{ ...golfer, index: '10.1', tee: 'Black' }] });
    assert.notEqual(edited.golfers[0].quota, 40);
    assert.equal((await api({ action: 'state', code: match.match.code })).match.quota.teams[0][0].quota, 40);
    assert.deepEqual((await api({ action: 'roster-write', token: a.token, revision: edited.revision, golfers: [] })).golfers, []);
    const preserved = (await api({ action: 'state', code: match.match.code })).match.quota.teams[0][0];
    assert.equal(preserved.id, golfer.id);
    assert.equal(preserved.quota, 40);
  });

  await t.test('Individual, team and combined validation and different group sizes', async () => {
    for (const [sizes, format] of [[[4, 2], 'individual'], [[3, 3], 'team'], [[4, 4], 'both'], [[5, 5], 'team'], [Array(8).fill(3), 'team']]) {
      const state = await api(setupQuota(sizes, format));
      assert.deepEqual(state.teams.map(team => team.playerNames.length), sizes);
      assert.equal(state.teams[0].scores[0].length, 18);
      assert.ok(state.teams.every(team => !team.claimed));
      await api({ action: 'cancel', code: state.match.code, ownerToken: state.ownerToken });
    }
    await api(setupQuota([4, 3], 'team'), 400);
    const fiveBall = setupQuota([5, 5], 'both');
    fiveBall.quota.ball = 'one_two_plus_three';
    fiveBall.quota.ballBetCents = 200;
    const ballMatch = await api(fiveBall);
    const savedBall = (await api({ action: 'state', code: ballMatch.match.code })).match.quota;
    assert.equal(savedBall.ball, 'one_two_plus_three');
    assert.equal(savedBall.ballBetCents, 200);
    fiveBall.quota.ballBetCents = 0;
    await api(fiveBall, 400);
    fiveBall.quota.ballBetCents = 200;
    fiveBall.quota.ball = 'one_two';
    await api(fiveBall, 400);
  });

  await t.test('Claims, cross-team authorization, revision locking, completion and owner removal', async () => {
    const initial = await api(setupQuota([2, 1], 'individual'));
    const { code } = initial.match;
    assert.match(code, /^\d{4}$/);
    const beforeClaim = await api({ action: 'state', code });
    assert.equal(beforeClaim.teams[0].playerNames[0], 'Player 1');
    assert.equal(beforeClaim.ownerToken, undefined);
    const makeClaim = slotNumber => ({ action: 'claim', code, slotNumber });
    const outcomes = await Promise.all([backend.api(makeClaim(1)), backend.api(makeClaim(1))]);
    assert.deepEqual(outcomes.map(item => item.status).sort(), [200, 409]);
    const first = outcomes.find(item => item.status === 200).payload;
    const second = await api(makeClaim(2));
    assert.match((await api({ action: 'state', code }, 403)).error, /All teams have been claimed/);
    await api({ action: 'state', code, captains: { [first.team.id]: 'wrong' } }, 403);
    await api({ action: 'state', code, ownerToken: initial.ownerToken });
    const auth = { code, captains: { [first.team.id]: first.captainToken } };
    await api({ action: 'state', ...auth });

    const score = ({ team, captainToken }, action, values = {}) => ({ action, code, captainToken, teamId: team.id,
      slotNumber: team.slotNumber, currentHole: 1, revision: team.updatedAt,
      scores: team.playerNames.map(() => Array(18).fill(4)), ...values });
    await api(score(first, 'update', { captainToken: second.captainToken }), 403);
    await api(score(first, 'update', { slotNumber: 2, scores: [Array(18).fill(4)] }), 403);
    await api(score(first, 'confirm', { scores: first.team.scores }), 400);
    await api(score(first, 'confirm', { captainToken: second.captainToken }), 403);
    const scores = first.team.scores.map(row => [...row]);
    scores[0][0] = 12;
    scores[1][0] = 5;
    scores[0][1] = 7;
    scores[1][1] = 8;
    const saved = await api(score(first, 'update', { scores }));
    const secondAuth = { code, captains: { [second.team.id]: second.captainToken } };
    const fromSecond = await api({ action: 'state', ...secondAuth });
    assert.deepEqual(fromSecond.sharedHoles, []);
    assert.deepEqual(fromSecond.teams[0].scores[0].slice(0, 2), [null, null]);
    assert.deepEqual((await api({ action: 'state', ...auth })).teams[0].scores[0].slice(0, 2), [12, 7]);
    const ownerView = await api({ action: 'state', code, ownerToken: initial.ownerToken });
    assert.deepEqual(ownerView.teams[0].scores[0].slice(0, 2), [null, null]);
    const secondScores = [Array(18).fill(null)];
    secondScores[0][0] = 5;
    const savedSecond = await api(score(second, 'update', { scores: secondScores }));
    const revealed = await api({ action: 'state', ...secondAuth });
    assert.deepEqual(revealed.sharedHoles, [0]);
    assert.deepEqual(revealed.teams[0].scores[0].slice(0, 2), [12, null]);
    await api(score(first, 'update'), 409);
    const fixed = await api(score({ ...first, team: saved.team }, 'update'));
    await api(score({ ...first, team: fixed.team }, 'confirm'));
    await api(score(first, 'update'), 409);
    assert.equal((await api({ action: 'state', ...auth })).match.status, 'live');
    await api({ action: 'delete', code, ownerToken: initial.ownerToken }, 409);
    await api(score({ ...second, team: savedSecond.team }, 'confirm'));
    const final = await api({ action: 'state', ...auth });
    assert.equal(final.match.status, 'completed');
    assert.equal(final.sharedHoles.length, 18);
    assert.ok(final.teams.every(team => team.confirmed && team.verified));
    await api({ action: 'cancel', code, ownerToken: initial.ownerToken }, 409);
    await api({ action: 'delete', code, ownerToken: first.captainToken }, 403);
    await api({ action: 'delete', code, ownerToken: initial.ownerToken });
    await api({ action: 'state', ...auth }, 404);
  });

  await t.test('A shared hole waits for all three scoring groups and every player score', async () => {
    const match = await api(setupQuota([3, 3, 3], 'both'));
    const code = match.match.code;
    const ownerView = () => api({ action: 'state', code, ownerToken: match.ownerToken });
    const save = (claim, scores) => api({
      action: 'update', code, teamId: claim.team.id, captainToken: claim.captainToken,
      slotNumber: claim.team.slotNumber, revision: claim.team.updatedAt, currentHole: 1, scores
    });
    const cards = [4, 5, 6].map(value => Array.from({ length: 3 }, () => [value, value, ...Array(16).fill(null)]));
    for (const slotNumber of [1, 2]) {
      const claim = await api({ action: 'claim', code, slotNumber });
      await save(claim, cards[slotNumber - 1]);
    }
    assert.deepEqual((await ownerView()).sharedHoles, []);
    const last = await api({ action: 'claim', code, slotNumber: 3 });
    cards[2][0][0] = null;
    const saved = await save(last, cards[2]);
    const partial = await ownerView();
    assert.deepEqual(partial.sharedHoles, [1]);
    assert.deepEqual(partial.teams.map(team => team.scores[0].slice(0, 2)), [
      [null, 4], [null, 5], [null, 6]
    ]);
    cards[2][0][0] = 6;
    await save({ ...last, team: saved.team }, cards[2]);
    assert.deepEqual((await ownerView()).sharedHoles, [0, 1]);
  });

  await t.test('Legacy 4- and 5-player Ball game creation, join, caps, completion and cancellation', async () => {
    for (const [playerCount, gameType] of [[4, 'one_two'], [5, 'one_two'], [5, 'one_two_plus_three']]) {
      const match = await api({ action: 'create', playerCount, gameType, teamCount: 2 });
      const { code } = match.match;
      assert.equal(match.match.gameType, gameType);
      await api({ action: 'state', code });
      for (let slotNumber = 1; slotNumber <= 2; slotNumber++) {
        const playerNames = Array.from({ length: playerCount }, (_, i) => `Player ${i + 1}`);
        const claim = await api({ action: 'claim', code, slotNumber, teamName: 'Paul', playerNames });
        const request = { action: 'confirm', code, teamId: claim.team.id, captainToken: claim.captainToken, verified: true,
          scores: playerNames.map(() => Array(18).fill(4)) };
        await api({ ...request, scores: playerNames.map(() => Array(18).fill(8)) }, 400);
        const confirmed = await api(request);
        if (slotNumber === 1) {
          assert.deepEqual(confirmed.state.sharedHoles, []);
          const spectator = await api({ action: 'state', code });
          assert.equal(spectator.teams[0].scores[0][0], null);
        }
      }
      assert.ok((await api({ action: 'state', code })).teams.every(team => team.confirmed));
      await api({ action: 'delete', code, ownerToken: match.ownerToken });
    }
    const match = await api({ action: 'create', playerCount: 4, teamCount: 2, gameType: 'one_two' });
    await api({ action: 'cancel', code: match.match.code, ownerToken: match.ownerToken });
  });
});
