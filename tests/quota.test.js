const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const test = require('node:test');
const q = require('../quota');

function golfers(count, indexes = [8.4]) {
  return Array.from({ length: count }, (_, i) => q.golfer({
    id: randomUUID(), name: `Golfer ${i + 1}`, tee: 'Silver', index: indexes[i % indexes.length]
  }));
}

function fixture(sizes, options = {}) {
  const all = golfers(sizes.reduce((a, b) => a + b), options.indexes);
  const competition = options.competition || 'both';
  const teams = sizes.map(size => all.splice(0, size));
  const config = q.configuration({ competition, teams, bets: options.bets || [] });
  const cards = teams.map((team, i) => ({
    slotNumber: i + 1,
    scores: team.map((_, j) => q.course.pars.map((par, hole) => options.score ? options.score(i, j, par, hole) : par))
  }));
  const results = q.results(config, cards);
  return { config, cards, results, settle: () => q.settlement(config.bets, results) };
}
const bet = (key, cents = 1000) => ({ key, cents });

test('Colonial tees, pars, 100% handicap, plus entry, exact half rounding and negative targets', () => {
  assert.deepEqual(Object.keys(q.course.tees), ['Black', 'Blue', 'Gold', 'Silver', 'White', 'Red']);
  assert.equal(q.course.tees.Red.rating, 71.9);
  assert.deepEqual([q.course.pars.slice(0, 9), q.course.pars.slice(9)].map(n => n.reduce((a, b) => a + b)), [36, 36]);
  const g = golfers(1)[0];
  assert.equal(g.courseHandicap, 8);
  assert.equal(g.quota, 28);
  assert.notEqual(q.golfer({ ...g, tee: 'Black' }).quota, g.quota);
  const plus = q.golfer({ ...g, index: '+2.1' });
  assert.equal(plus.index, -2.1);
  assert.equal(plus.courseHandicap, -4);
  assert.equal(plus.quota, 40);
  assert.equal(q.formatIndex(plus.index), '+2.1');
  assert.equal(q.golfer({ ...g, index: '54.0' }).quota, -24);
  assert.equal(q.golfer({ ...g, index: '0.0', tee: 'White' }).courseHandicap, -3);
  assert.throws(() => q.golfer({ ...g, tee: 'Pink' }));
  assert.throws(() => q.golfer({ ...g, index: '8.45' }));
  const exact = { par: 72, tees: { Test: { slope: 113, rating: 72 } } };
  assert.equal(q.golfer({ ...g, index: '+0.5', tee: 'Test' }, exact).courseHandicap, 0);
  assert.equal(q.golfer({ ...g, index: '0.5', tee: 'Test' }, exact).courseHandicap, 1);
});

test('Team size options, skill bands, balanced totals, equal groups and manual swaps', () => {
  for (const [count, sizes] of [[5, []], [6, [3]], [8, [4]], [9, [3]], [10, [5]], [12, [3, 4]], [15, [3, 5]], [16, [4]], [20, [4, 5]], [24, [3, 4]]]) {
    assert.deepEqual(q.teamSizes(count), sizes);
    for (const size of sizes) {
      const roster = golfers(count, Array.from({ length: count }, (_, i) => i));
      const teams = q.balance(roster, size);
      const ranked = [...roster].sort((a, b) => a.courseHandicap - b.courseHandicap);
      const teamCount = count / size;
      assert.equal(new Set(teams.flat().map(g => g.id)).size, count);
      teams.forEach(team => {
        assert.equal(team.length, size);
        team.forEach((g, i) => assert.ok(ranked.slice(i * teamCount, (i + 1) * teamCount).includes(g)));
      });
      const before = q.totalHandicap(teams[0]);
      [teams[0][0], teams[1][size - 1]] = [teams[1][size - 1], teams[0][0]];
      assert.notEqual(q.totalHandicap(teams[0]), before);
      assert.doesNotThrow(() => q.configuration({ competition: 'team', teams, bets: [] }));
    }
  }
  const teams = q.balance(golfers(8, [8, 9, 10, 12, 12, 16, 17, 21]), 4);
  assert.ok(Math.abs(q.totalHandicap(teams[0]) - q.totalHandicap(teams[1])) <= 2);
  assert.throws(() => fixture([3, 4]), /equal teams/);
  assert.throws(() => fixture([4]), /at least two/);
  assert.doesNotThrow(() => fixture([4, 1], { competition: 'individual' }));
  assert.throws(() => fixture([2, 1], { competition: 'individual', bets: [bet('team-front')] }));
  assert.throws(() => fixture([3, 3], { competition: 'team', bets: [bet('individual-overall')] }));
  assert.throws(() => fixture([3, 3], { bets: [bet('team-front', 0)] }));
  assert.throws(() => fixture([3, 3], { bets: [bet('team-front'), bet('team-front')] }));
});

test('All gross point values, scores above seven, missing scores and exceptional holes', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 8, 999, null].map(score => q.scorePoints(score, 4)), [16, 8, 4, 2, 1, 0, 0, 0, null]);
  assert.equal(q.scorePoints(1, 5), 16);
  assert.equal(q.scorePoints(0, 4), null);
});

test('Front, back and overall include half quotas, correct gross and common-hole standings', () => {
  const round = fixture([3, 3], { indexes: [9.6], score: (i, j, par, h) => i === 0 && j === 0 && h === 9 ? null : par });
  const p = round.results.individual[0];
  assert.deepEqual(q.segmentResult(p, 'front'), { quota: 13.5, earned: 18, completed: 9, gross: 36, result: 4.5 });
  assert.equal(q.leaderboard(round.results.individual, 'back').common.back.length, 8);
  assert.equal(q.leaderboard(round.results.team, 'front').common.front.length, 9);
  assert.equal(round.settle(), null);
  round.cards[0].scores[0][9] = 9;
  const updated = q.results(round.config, round.cards);
  assert.deepEqual(q.segmentResult(updated.individual[0], 'back'), { quota: 13.5, earned: 16, completed: 9, gross: 41, result: 2.5 });
  assert.deepEqual(q.segmentResult(updated.individual[0], 'overall'), { quota: 27, earned: 34, completed: 18, gross: 77, result: 7 });
  assert.equal(q.leaderboard(updated.team, 'overall').rows[0].entry.id, 1);
  assert.equal(q.leaderboard(updated.individual, 'overall').rows.at(-1).entry.id, p.id);
});

test('Two-, three- and four-team pots and tied winners', () => {
  for (const count of [2, 3, 4]) {
    const round = fixture(Array(count).fill(4), {
      score: (i, j, par, h) => i === 0 && h === 0 && j === 0 ? par - 1 : par,
      bets: [bet('team-overall')]
    });
    const { bets: [result], won, lost } = round.settle();
    assert.equal(result.label, 'Team Overall 18 holes');
    const savedBets = round.config.bets.map(item => ({ ...item, label: 'Team Overall 18' }));
    assert.equal(q.settlement(savedBets, round.results).bets[0].label, 'Team Overall 18 holes');
    assert.equal(result.pot, (count - 1) * 4000);
    assert.equal(result.share, (count - 1) * 1000);
    assert.equal(result.winners.length, 1);
    assert.equal(won, lost);
  }
  const tied = fixture([4, 4, 4], { score: (i, j, par, h) => i < 2 && h === 0 ? par - 1 : par,
    bets: [bet('team-overall')] }).settle();
  assert.equal(tied.bets[0].winners.length, 2);
  assert.equal(tied.bets[0].pot, 4000);
  assert.equal(tied.bets[0].share, 500);
});

test('Individual winning pots, all tied, mixed bets and fractional-cent winners', () => {
  for (const winningCount of [1, 2]) {
    const result = fixture([4, 4, 4], { score: (i, j, par, h) => i === 0 && j < winningCount && h === 0 ? par - 1 : par,
      bets: [bet('individual-overall')] }).settle();
    assert.equal(result.bets[0].pot, (12 - winningCount) * 1000);
    assert.equal(result.bets[0].share, (12 - winningCount) * 1000 / winningCount);
  }
  const tied = fixture([3, 3], { bets: [bet('team-front'), bet('individual-overall')] }).settle();
  assert.deepEqual(tied.bets.map(b => b.pot), [0, 0]);
  assert.equal(tied.won, 0);
  const split = fixture([3, 3, 3], {
    score: (i, j, par, h) => i < 2 && j === 0 && h < 9 ? par - 1 : i === 2 && j === 1 && h === 9 ? par - 1 : par,
    bets: [bet('team-front', 501), bet('team-back', 700), bet('individual-overall', 333)]
  }).settle();
  assert.deepEqual(split.bets.map(b => b.remainder), [3, 0, 1]);
  assert.deepEqual(split.bets.map(b => Object.values(b.amounts).reduce((a, b) => a + b)), [0, 0, 0]);
  assert.equal(split.won, split.lost);
  assert.equal(Object.values(split.net).reduce((a, b) => a + b), 0);
});

test('Handicap Skins bases strokes on the lowest course handicap, including ties and plus handicaps', () => {
  const players = [
    { id: 'a', courseHandicap: -2 }, { id: 'b', courseHandicap: -2 },
    { id: 'c', courseHandicap: 1 }, { id: 'd', courseHandicap: 18 }
  ];
  assert.deepEqual(q.skinsHandicaps(players), { a: 0, b: 0, c: 3, d: 20 });
  const indexes = q.course.strokeIndexes;
  assert.deepEqual([...indexes].sort((a, b) => a - b), Array.from({ length: 18 }, (_, i) => i + 1));
  assert.equal(indexes[7], 1);
  assert.equal(indexes[12], 2);
  assert.equal(indexes[14], 18);
  assert.equal(q.strokesOnHole(20, indexes[7]), 2);
  assert.equal(q.strokesOnHole(20, indexes[12]), 2);
  assert.equal(q.strokesOnHole(20, indexes[14]), 1);
  assert.equal(q.strokesOnHole(3, indexes[7]), 1);
  assert.equal(q.strokesOnHole(3, indexes[8]), 0);
  assert.equal(q.strokesOnHole(0, indexes[7]), 0);
});

test('Handicap Skins awards the unique low net, with optional carryover and pending scores', () => {
  const players = [
    { id: 'a', courseHandicap: 5, scores: [4, 4, null, 4, 4] },
    { id: 'b', courseHandicap: 7, scores: [5, 4, 4, 5, 4] },
    { id: 'c', courseHandicap: 5, scores: [5, 5, 4, 5, 4] }
  ];
  const indexes = [1, 3, 4, 2, 5];
  const noCarry = q.skinsResults({ ties: 'none' }, indexes, players);
  assert.deepEqual(noCarry.holes.map(hole => hole.status), ['tied', 'tied', 'pending', 'tied', 'tied']);
  players[1].scores[3] = 4;
  assert.equal(q.skinsResults({ ties: 'none' }, indexes, players).holes[3].winner.id, 'b');
  assert.equal(q.skinsResults({ ties: 'carry' }, indexes, players).holes[3].status, 'pending');
  players[0].scores[2] = 4;
  const carry = q.skinsResults({ ties: 'carry' }, indexes, players);
  assert.deepEqual(carry.totals, { a: 0, b: 4, c: 0 });
  assert.equal(carry.holes[3].lowNet, 3);
  assert.equal(carry.carried, 1);
  assert.equal(q.skinsResults({ ties: 'none' }, indexes, players).totals.b, 1);
  const teams = [golfers(2)];
  assert.equal(q.configuration({ competition: 'individual', teams, bets: [] }).skins, undefined);
  assert.deepEqual(q.configuration({ competition: 'individual', teams, bets: [], skins: { ties: 'carry' } }).skins, { ties: 'carry' });
  assert.throws(() => q.configuration({ competition: 'individual', teams: [golfers(1)], bets: [], skins: { ties: 'carry' } }), /two golfers/);
  assert.throws(() => q.configuration({ competition: 'individual', teams, bets: [], skins: { ties: 'invalid' } }), /tied holes/);
});

test('Companion Ball permits the right formats and uses the full Course Handicap', () => {
  for (const [size, ball] of [[4, 'one_two'], [5, 'one_two_plus_three']]) {
    const teams = [golfers(size), golfers(size)];
    assert.equal(q.ballFormat(teams), ball);
    const input = { competition: 'both', teams, bets: [], ball };
    assert.equal(q.configuration(input).ball, ball);
    assert.equal(q.configuration(input).ballBetCents, 1000);
    assert.equal(q.configuration({ ...input, ballBetCents: 200 }).ballBetCents, 200);
    for (const invalid of [0, -2, 2.5, '200', q.maxBetCents + 1]) {
      assert.throws(() => q.configuration({ ...input, ballBetCents: invalid }), /Ball bet/);
    }
  }
  const teams = [golfers(3), golfers(3)];
  assert.throws(() => q.configuration({ competition: 'both', teams, bets: [], ball: 'one_two' }), /equal teams/);
  assert.throws(() => q.configuration({ competition: 'individual', teams: [golfers(4), golfers(5)], bets: [], ball: 'one_two' }), /equal teams/);
  const indexes = [1, 2, 17, 18, 8, 12];
  const gross = [4, 4, 4, 4, null, 10];
  assert.deepEqual(q.ballNetScores(gross, 5, indexes), [3, 3, 4, 4, '', 10]);
  assert.deepEqual(q.ballNetScores(gross, 20, indexes), [2, 2, 3, 3, '', 9]);
  assert.deepEqual(q.ballNetScores(gross, -2, indexes), [4, 4, 5, 5, '', 10]);
  assert.deepEqual(q.ballNetScores([1, 1, 1], 20, [1, 2, 18]), [-1, -1, 0]);
});
