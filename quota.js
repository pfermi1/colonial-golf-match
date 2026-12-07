/* Shared Quota rules. This file runs in the browser and in the Netlify function. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ColonialQuota = factory();
})(globalThis, function () {
  const course = {
    id: 'colonial-men-v1',
    name: 'Colonial Country Club',
    par: 72,
    pars: [5, 4, 3, 4, 3, 4, 5, 4, 4, 4, 4, 3, 4, 4, 3, 5, 4, 5],
    // Men’s stroke index from the Colonial South scorecard.
    strokeIndexes: [7, 5, 17, 3, 15, 11, 9, 1, 13, 12, 8, 16, 2, 6, 18, 10, 4, 14],
    tees: {
      Black: { rating: 75.3, slope: 138 },
      Blue: { rating: 73.8, slope: 136 },
      Gold: { rating: 71.8, slope: 134 },
      Silver: { rating: 70.0, slope: 130 },
      White: { rating: 68.7, slope: 120 },
      Red: { rating: 71.9, slope: 122 }
    }
  };
  const segments = {
    front: { label: 'Front 9', holes: Array.from({ length: 9 }, (_, i) => i) },
    back: { label: 'Back 9', holes: Array.from({ length: 9 }, (_, i) => i + 9) },
    overall: { label: 'Overall 18', holes: Array.from({ length: 18 }, (_, i) => i) }
  };
  const maxPlayers = 60;
  const maxBetCents = 1000000;
  const competitions = {
    individual: ['individual'],
    team: ['team'],
    both: ['team', 'individual']
  };

  function parseIndex(value) {
    const text = String(value ?? '').trim();
    if (!/^[+-]?(?:\d+(?:\.\d)?|\.\d)$/.test(text)) return null;
    const index = text.startsWith('+') ? -Number(text.slice(1)) : Number(text);
    return index >= -54 && index <= 54 ? index || 0 : null;
  }

  function formatIndex(index) {
    return index < 0 ? `+${Math.abs(index).toFixed(1)}` : index.toFixed(1);
  }

  function golfer(input, config = course) {
    const id = String(input?.id ?? '');
    const name = String(input?.name ?? '').trim().replace(/\s+/g, ' ');
    const index = parseIndex(input?.index);
    const tee = input?.tee;
    if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id) ||
        !name || name.length > 40 || index === null || !Object.hasOwn(config.tees, tee)) {
      throw new Error('Enter a name, a Handicap Index with up to one decimal (e.g. 8.4 or +2.1), and a tee.');
    }
    const { slope, rating } = config.tees[tee];
    const scaled = Math.round(index * 10) * slope + Math.round((rating - config.par) * 10) * 113;
    const courseHandicap = Math.floor((scaled + 565) / 1130);
    return { id, name, index, tee, courseHandicap, quota: 36 - courseHandicap };
  }

  function teamSizes(count) {
    return [3, 4, 5].filter(size => count >= 2 * size && count <= maxPlayers && count % size === 0);
  }

  function totalHandicap(players) {
    return players.reduce((sum, player) => sum + player.courseHandicap, 0);
  }

  function balance(players, size, seed = 0) {
    if (!teamSizes(players.length).includes(size)) throw new Error('Choose an available team size.');
    const count = players.length / size;
    const ranked = [...players].sort((a, b) => a.courseHandicap - b.courseHandicap);
    const groups = Array.from({ length: size }, (_, i) => ranked.slice(i * count, (i + 1) * count));
    const average = totalHandicap(players) / count;
    const cost = totals => (Math.max(...totals) - Math.min(...totals)) * 10000000 +
      totals.reduce((sum, total) => sum + (total - average) ** 2, 0);
    let best;
    let bestCost = Infinity;
    let randomState = (seed + 1) >>> 0;
    function random() {
      randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
      return randomState / 4294967296;
    }
    for (let attempt = 0; attempt < 36; attempt++) {
      const teams = Array.from({ length: count }, () => []);
      const totals = Array(count).fill(0);
      groups.forEach(group => {
        if (attempt === 0) {
          const order = totals.map((_, i) => i).sort((a, b) => totals[b] - totals[a]);
          group.forEach((player, i) => {
            teams[order[i]].push(player);
            totals[order[i]] += player.courseHandicap;
          });
        } else {
          const shuffled = [...group];
          for (let i = count - 1; i > 0; i--) {
            const j = Math.floor(random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
          }
          shuffled.forEach((player, i) => {
            teams[i].push(player);
            totals[i] += player.courseHandicap;
          });
        }
      });
      // Improve the spread by exchanging players within the same skill band.
      let score = cost(totals);
      for (let pass = 0; pass < 60; pass++) {
        let move;
        let improvement = score;
        for (let a = 0; a < count; a++) {
          for (let b = a + 1; b < count; b++) {
            for (let band = 0; band < size; band++) {
              const delta = teams[b][band].courseHandicap - teams[a][band].courseHandicap;
              if (!delta) continue;
              totals[a] += delta;
              totals[b] -= delta;
              const next = cost(totals);
              totals[a] -= delta;
              totals[b] += delta;
              if (next < improvement - 0.000001) {
                improvement = next;
                move = { a, b, band, delta };
              }
            }
          }
        }
        if (!move) break;
        const { a, b, band, delta } = move;
        [teams[a][band], teams[b][band]] = [teams[b][band], teams[a][band]];
        totals[a] += delta;
        totals[b] -= delta;
        score = improvement;
      }
      if (score < bestCost || (score === bestCost && seed && random() < 0.25)) {
        bestCost = score;
        best = teams;
      }
    }
    return best;
  }

  function betLabel(kind, segment) {
    if (kind === 'team' && segment === 'overall') return 'Team Overall 18 holes';
    return `${kind === 'team' ? 'Team' : 'Individual'} ${segments[segment].label}`;
  }

  function betOptions(competition) {
    return (competitions[competition] || []).flatMap(kind => Object.keys(segments).map(segment => ({
      key: `${kind}-${segment}`, kind, segment,
      label: betLabel(kind, segment)
    })));
  }

  function ballFormat(teams) {
    const count = teams[0]?.length;
    if (teams.length < 2 || ![4, 5].includes(count) || teams.some(team => team.length !== count)) return null;
    return count === 4 ? 'one_two' : 'one_two_plus_three';
  }

  function defaultBallBetCents(teamCount) {
    return teamCount === 2 ? 1000 : 500;
  }

  function configuration(input) {
    const { competition, teams, bets, skins, ball, ballBetCents } = input ?? {};
    if (!Object.hasOwn(competitions, competition) || !Array.isArray(teams) || !teams.length ||
        teams.some(team => !Array.isArray(team) || team.length < 1 || team.length > 5)) {
      throw new Error('Choose a competition and assign every golfer to a scoring group.');
    }
    const players = teams.flat();
    if (!players.length || players.length > maxPlayers) throw new Error(`Choose 1–${maxPlayers} golfers.`);
    const normalized = teams.map(team => team.map(player => golfer(player)));
    if (new Set(players.map(p => p.id)).size !== players.length) throw new Error('Each golfer must appear exactly once.');
    if (competition !== 'individual' && (!teamSizes(players.length).includes(teams[0].length) ||
        teams.some(team => team.length !== teams[0].length))) {
      throw new Error('Team Quota requires at least two equal teams of 3, 4 or 5 golfers.');
    }
    if (!Array.isArray(bets)) throw new Error('Invalid bet selection.');
    const available = betOptions(competition);
    const seen = new Set();
    const selected = bets.map(bet => {
      const option = available.find(item => item.key === bet?.key);
      if (!option || seen.has(option.key) || !Number.isInteger(bet.cents) || bet.cents < 1 || bet.cents > maxBetCents) {
        throw new Error('Check each selected bet amount.');
      }
      seen.add(option.key);
      return { ...option, cents: bet.cents };
    });
    if (skins != null && (players.length < 2 || !['none', 'carry'].includes(skins.ties))) {
      throw new Error('Handicap Skins needs at least two golfers and a rule for tied holes.');
    }
    const format = ballFormat(normalized);
    if (ball != null && (!format || ball !== format)) {
      throw new Error('Handicap Ball needs equal teams of four for 1 / 2 Ball or five for 1 / 2+3 Ball.');
    }
    if (ballBetCents !== undefined &&
        (!ball || !Number.isInteger(ballBetCents) || ballBetCents < 1 || ballBetCents > maxBetCents)) {
      throw new Error('Enter a valid dollar amount per Ball bet.');
    }
    return { competition, course, teams: normalized, bets: selected,
      ...(skins ? { skins: { ties: skins.ties } } : {}),
      ...(ball ? { ball, ballBetCents: ballBetCents ?? defaultBallBetCents(normalized.length) } : {}) };
  }

  function scorePoints(gross, par) {
    if (!Number.isSafeInteger(gross) || gross < 1) return null;
    const difference = par - gross;
    return difference < -1 ? 0 : 2 ** (Math.min(difference, 3) + 1);
  }

  function results(config, scoreTeams) {
    const players = [];
    const teams = config.teams.map((members, teamIndex) => {
      const scoreTeam = scoreTeams.find(team => team.slotNumber === teamIndex + 1);
      const entries = members.map((member, index) => {
        const scores = scoreTeam?.scores?.[index] || [];
        const points = config.course.pars.map((par, hole) => scorePoints(scores[hole], par));
        return { ...member, scores, points, members: [member.id], targets: member.quota };
      });
      players.push(...entries);
      const points = config.course.pars.map((_, hole) => entries.some(p => p.points[hole] === null)
        ? null : entries.reduce((sum, p) => sum + p.points[hole], 0));
      return { id: teamIndex, name: `Team ${members[0].name}`, points,
        members: entries.map(p => p.id), targets: entries.reduce((sum, p) => sum + p.quota, 0) };
    });
    return { individual: players, team: teams };
  }

  function skinsHandicaps(players) {
    const lowest = Math.min(...players.map(player => player.courseHandicap));
    return Object.fromEntries(players.map(player => [player.id, player.courseHandicap - lowest]));
  }

  function strokesOnHole(handicap, strokeIndex) {
    if (handicap < 0) return -Math.floor((-handicap + strokeIndex - 1) / 18) || 0;
    return Math.floor((handicap + 18 - strokeIndex) / 18);
  }

  function ballNetScores(grossScores, courseHandicap, strokeIndexes) {
    // Keep blanks distinct from zero and negative net scores.
    return strokeIndexes.map((strokeIndex, hole) => {
      const gross = grossScores?.[hole];
      return Number.isSafeInteger(gross) && gross > 0 ? gross - strokesOnHole(courseHandicap, strokeIndex) : '';
    });
  }

  function skinsResults(settings, strokeIndexes, players) {
    const handicaps = skinsHandicaps(players);
    const totals = Object.fromEntries(players.map(player => [player.id, 0]));
    const carries = settings.ties === 'carry';
    let carried = 0;
    let waiting = false;
    const holes = strokeIndexes.map((strokeIndex, hole) => {
      const missing = players.some(player => !Number.isSafeInteger(player.scores[hole]) || player.scores[hole] < 1);
      if (missing || waiting) {
        waiting = carries;
        return { hole, strokeIndex, status: 'pending' };
      }
      const nets = players.map(player => player.scores[hole] - strokesOnHole(handicaps[player.id], strokeIndex));
      const lowNet = Math.min(...nets);
      const leaders = players.filter((_, index) => nets[index] === lowNet);
      if (leaders.length !== 1) {
        if (carries) carried++;
        return { hole, strokeIndex, status: 'tied', lowNet, carried };
      }
      const winner = leaders[0];
      const won = 1 + carried;
      totals[winner.id] += won;
      carried = 0;
      return { hole, strokeIndex, status: 'won', winner, lowNet, won };
    });
    return { handicaps, totals, holes, carried };
  }

  function segmentResult(entry, segment, holes = segments[segment].holes) {
    const segmentHoles = segments[segment].holes;
    const quota = segment === 'overall' ? entry.targets : entry.targets / 2;
    const earned = holes.reduce((sum, hole) => sum + (entry.points[hole] ?? 0), 0);
    const completed = segmentHoles.filter(hole => entry.points[hole] !== null).length;
    const gross = entry.scores && completed
      ? segmentHoles.reduce((sum, hole) => sum + (entry.scores[hole] ?? 0), 0) : null;
    return { quota, earned, completed, gross, result: holes.length ? earned - quota * holes.length / segmentHoles.length : null };
  }

  function leaderboard(entries, sortSegment) {
    const common = Object.fromEntries(Object.entries(segments).map(([key, value]) =>
      [key, value.holes.filter(hole => entries.every(entry => entry.points[hole] !== null))]));
    const rows = entries.map(entry => ({
      entry,
      segments: Object.fromEntries(Object.keys(segments).map(key => [key, segmentResult(entry, key, common[key])]))
    }));
    rows.sort((a, b) => (b.segments[sortSegment].result ?? -Infinity) - (a.segments[sortSegment].result ?? -Infinity)
      || a.entry.name.localeCompare(b.entry.name));
    return { rows, common };
  }

  function settlement(bets, standings) {
    if (standings.individual.some(player => player.points.includes(null))) return null;
    const net = Object.fromEntries(standings.individual.map(player => [player.id, 0]));
    const settled = bets.map(bet => {
      const entries = standings[bet.kind];
      const scores = entries.map(entry => segmentResult(entry, bet.segment).result);
      const top = Math.max(...scores);
      const winners = entries.filter((_, i) => scores[i] === top);
      const winningIds = new Set(winners.flatMap(entry => entry.members));
      const losingIds = Object.keys(net).filter(id => !winningIds.has(id));
      const pot = losingIds.length * bet.cents;
      const share = Math.floor(pot / winningIds.size);
      const remainder = pot % winningIds.size;
      const amounts = Object.fromEntries(losingIds.map(id => [id, -bet.cents]));
      // Award leftover cents in stable scorecard order.
      Object.keys(net).filter(id => winningIds.has(id)).forEach((id, i) => {
        amounts[id] = share + Number(i < remainder);
      });
      Object.keys(net).forEach(id => { net[id] += amounts[id]; });
      return { ...bet, label: betLabel(bet.kind, bet.segment), winners, pot, share, remainder, amounts };
    });
    const won = Object.values(net).reduce((sum, cents) => sum + Math.max(0, cents), 0);
    const lost = Object.values(net).reduce((sum, cents) => sum + Math.max(0, -cents), 0);
    return { bets: settled, net, won, lost };
  }

  return { course, segments, maxPlayers, maxBetCents, competitions, golfer, formatIndex, teamSizes,
    totalHandicap, balance, betOptions, configuration, scorePoints, results, segmentResult, leaderboard, settlement,
    skinsHandicaps, strokesOnHole, skinsResults, ballFormat, ballNetScores, defaultBallBetCents };
});
