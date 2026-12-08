const assert = require('node:assert/strict');
const test = require('node:test');
const { randomUUID } = require('node:crypto');
const { chromium, webkit, devices } = require('playwright');
const { startBackend } = require('./local-backend');
const quota = require('../quota');

const engine = process.env.QUOTA_BROWSER === 'webkit' ? webkit : chromium;
const executablePath = process.env.QUOTA_BROWSER_PATH;

const click = (page, name) => page.getByRole('button', { name, exact: true }).click();
const gotoSetup = async (page, url) => {
  await page.goto(url);
  await click(page, 'Start a Match');
  await page.selectOption('#sharedGameType', 'quota');
  await click(page, 'Set up Quota');
};

test(`Full Quota workflow and legacy scoring in ${engine.name()}`, { timeout: 120000 }, async t => {
  const backend = await startBackend();
  let browser;
  t.after(async () => {
    await browser?.close();
    await backend.close();
  });
  const url = await backend.listen();
  browser = await engine.launch(executablePath ? { executablePath } : {});
  const owner = await browser.newContext({ viewport: { width: 1180, height: 900 } });
  const contextOptions = { ...devices['iPhone 13'], defaultBrowserType: undefined };
  const phoneA = await browser.newContext(contextOptions);
  const phoneB = await browser.newContext(contextOptions);
  const outsider = await browser.newContext(contextOptions);
  const creator = await owner.newPage();
  const a = await phoneA.newPage();
  const b = await phoneB.newPage();
  const guest = await outsider.newPage();
  const errors = [];
  for (const page of [creator, a, b, guest]) {
    page.setDefaultTimeout(6500);
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
  }

  await gotoSetup(creator, url);
  for (const [i, name] of ['Paul', 'Steve', 'Ron', 'Mike', 'Tim', 'Bill', 'Rick', 'Tom', 'Sam', 'Alex'].entries()) {
    await click(creator, 'Add golfer');
    await creator.getByLabel('Name', { exact: true }).fill(name);
    await creator.getByLabel('HCP Index', { exact: true }).fill(i === 0 ? '+2.1' : String(8.4 + i));
    await creator.getByLabel('Tee', { exact: true }).selectOption(i === 0 ? 'Blue' : 'Silver');
    await click(creator, 'Save golfer');
    await creator.getByRole('button', { name: `Edit ${name}`, exact: true }).waitFor();
  }
  await click(creator, 'Edit Steve');
  await creator.getByLabel('HCP Index', { exact: true }).fill('8.4');
  await creator.getByLabel('Tee', { exact: true }).selectOption('Silver');
  assert.match(await creator.locator('[data-golfer-preview]').textContent(), /Course HCP 8 · Quota 28/);
  await click(creator, 'Save golfer');
  await creator.locator('[data-edit-form]').waitFor({ state: 'hidden' });
  await click(creator, 'Match options');
  await click(creator, 'Set up Quota');
  assert.equal(await creator.locator('[data-select]:checked').count(), 10);
  await creator.getByRole('checkbox', { name: 'Sam', exact: true }).uncheck();
  await creator.getByRole('checkbox', { name: 'Alex', exact: true }).uncheck();
  await click(creator, 'Review selected golfers');
  await creator.getByRole('columnheader', { name: 'Adj HCP', exact: true }).waitFor();
  const paulReview = creator.getByRole('row', { name: /Paul.*Blue/ });
  const steveReview = creator.getByRole('row', { name: /Steve.*Silver/ });
  assert.deepEqual(await paulReview.getByRole('cell').allTextContents(), ['+2.1', 'Blue', '+1', '0', '37']);
  assert.deepEqual(await steveReview.getByRole('cell').allTextContents(), ['8.4', 'Silver', '8', '9', '28']);
  await click(creator, 'Edit golfers');
  await creator.getByRole('checkbox', { name: 'Paul', exact: true }).uncheck();
  await click(creator, 'Review selected golfers');
  assert.deepEqual(await steveReview.getByRole('cell').allTextContents(), ['8.4', 'Silver', '8', '0', '28']);
  await click(creator, 'Edit golfers');
  await creator.getByRole('checkbox', { name: 'Paul', exact: true }).check();
  assert.equal(await creator.locator('[data-select]:checked').count(), 8);
  await creator.getByText('Use a saved group roster').click();
  await click(creator, 'Create saved roster');
  await creator.evaluate(() => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: async ({ url }) => {
      window.testSharedRosterUrl = url;
    } });
  });
  await click(creator, 'Share roster access');
  const rosterLink = await creator.evaluate(() => window.testSharedRosterUrl);
  const link = new URL(rosterLink);
  assert.equal(link.origin, url);
  assert.equal(link.search, '');
  assert.match(link.hash, /^#quota-roster=[a-f\d]{48}$/);
  const rosterToken = link.hash.slice('#quota-roster='.length);
  assert.equal(await creator.locator('[data-select]:checked').count(), 8);

  // The Ball selector is available before groups are built, even with Individual Quota.
  await creator.getByRole('checkbox', { name: 'Sam', exact: true }).check();
  await creator.getByRole('checkbox', { name: 'Alex', exact: true }).check();
  await creator.getByLabel('Competition').selectOption('individual');
  await click(creator, 'Review selected golfers');
  await click(creator, 'Confirm golfers');
  const ballSelect = creator.getByLabel('Additional Ball match');
  await ballSelect.selectOption('one_two_plus_three');
  assert.equal(await creator.locator('.quota-groups article').count(), 0);
  await click(creator, 'Assign scoring groups');
  assert.deepEqual(await creator.locator('.quota-groups article p').evaluateAll(rows =>
    rows.map(row => row.querySelectorAll('br').length + 1)), [5, 5]);
  await click(creator, 'Edit golfers');

  await creator.getByLabel('Competition').selectOption('both');
  await creator.getByRole('checkbox', { name: 'Sam', exact: true }).uncheck();
  await creator.getByRole('checkbox', { name: 'Alex', exact: true }).uncheck();
  await click(creator, 'Review selected golfers');
  await click(creator, 'Confirm golfers');
  assert.equal(await ballSelect.inputValue(), '');
  assert.equal(await ballSelect.locator('option[value="one_two_plus_three"]').evaluate(option => option.disabled), true);
  await creator.getByRole('checkbox', { name: 'HCP Skins' }).check();
  await creator.getByLabel('Tied holes').selectOption('carry');
  await creator.getByRole('columnheader', { name: 'Skins strokes', exact: true }).waitFor();
  await ballSelect.selectOption('one_two');
  assert.equal(await creator.locator('.quota-groups article').count(), 0);
  assert.equal(await creator.getByLabel('Players per team', { exact: true }).inputValue(), '4');
  await creator.getByRole('textbox', { name: 'Ball bet amount per player' }).fill('2');
  await click(creator, 'Build teams');
  assert.equal(await ballSelect.inputValue(), 'one_two');
  assert.equal(await creator.locator('[data-ball-max-loss]').textContent(),
    '1 Ball $8.00 · 2 Ball $8.00 · Total $16.00');
  assert.equal(await creator.locator('.quota-groups article').count(), 2);
  const initialGroups = await creator.locator('.quota-groups').innerText();
  assert.match(initialGroups, /Steve · HCP 8 · Quota 28/);
  await creator.getByLabel('First golfer', { exact: true }).selectOption('0,0');
  await creator.getByLabel('Second golfer', { exact: true }).selectOption('1,0');
  await click(creator, 'Swap golfers');
  assert.notEqual(await creator.locator('.quota-groups').innerText(), initialGroups);
  for (const [label, amount] of [['Team Front 9', '5'], ['Team Back 9', '5'], ['Team Overall 18 holes', '10'], ['Individual Overall 18', '10']]) {
    await creator.getByLabel(label, { exact: true }).check();
    await creator.getByRole('textbox', { name: `${label} amount per player`, exact: true }).fill(amount);
  }
  assert.equal(await creator.locator('[data-max-loss]').textContent(), '$30.00');
  await click(creator, 'Create match code');
  await creator.locator('#sharedMatchPanel').waitFor();
  const code = await creator.locator('#sharedMatchCode').textContent();
  assert.match(code, /^\d{4}$/);
  await creator.getByRole('heading', { name: 'HCP Skins', exact: true }).waitFor();
  const createdQuota = (await backend.api({ action: 'state', code })).payload.match.quota;
  assert.equal(createdQuota.skins.ties, 'carry');
  assert.equal(createdQuota.ball, 'one_two');
  assert.equal(createdQuota.ballBetCents, 200);
  assert.ok((await creator.locator('#sharedTeams').innerText()).includes('Paul'));

  async function join(page) {
    await page.goto(url);
    await click(page, 'Join a Match');
    await page.getByLabel('4-digit match code').fill(code);
    await click(page, 'Open match');
  }
  await join(a);
  await a.locator('[data-claim="1"]').click();
  await a.locator('#quotaEntryPanel').waitFor();
  await join(b);
  await b.locator('[data-claim="2"]').click();
  await b.locator('#quotaEntryPanel').waitFor();
  await join(guest);
  await guest.getByText(`All teams have been claimed for Match ${code}.`).waitFor();
  await click(b, 'Save & exit');
  await b.locator('#sharedMatchPanel').waitFor();
  assert.equal(await b.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1), false);
  const teamAText = await a.locator('#quotaEntryPanel h2').textContent();
  const aEditor = a.locator('[data-quota-player="0"]');
  await aEditor.locator('[data-more-score]').click();
  await aEditor.getByLabel('Gross score (10–999)').fill('12');
  await aEditor.getByRole('button', { name: 'Set score' }).click();
  await a.getByText('12 strokes · 0 pts').waitFor();
  const fullStrokes = quota.strokesOnHole(createdQuota.teams[0][0].courseHandicap, createdQuota.course.strokeIndexes[0]);
  await aEditor.getByText(`Ball strokes: ${fullStrokes} · Net: ${12 - fullStrokes}`, { exact: true }).waitFor();
  await aEditor.locator('[data-gross="4"]').click();
  await a.getByText('4 strokes · 4 pts').waitFor();
  await aEditor.locator('[data-clear-score]').click();
  await aEditor.getByText('— pts').waitFor();
  await aEditor.locator('[data-gross="5"]').click();
  await a.getByText('Scores saved', { exact: true }).waitFor();

  const aSession = await a.evaluate(() => JSON.parse(localStorage.getItem('colonialSharedMatchV72')));
  const bSession = await b.evaluate(() => JSON.parse(localStorage.getItem('colonialSharedMatchV72')));
  const persisted = await backend.api({ action: 'state', code, captains: aSession.captains });
  assert.equal(persisted.payload.teams[0].scores[0][0], 5);
  const opponent = await backend.api({ action: 'state', code, captains: bSession.captains });
  assert.equal(opponent.payload.teams[0].scores[0][0], null);
  assert.deepEqual(opponent.payload.sharedHoles, []);
  const metadata = aEditor.locator('.quota-golfer-meta');
  assert.match(await metadata.innerText(), /Adj HCP \d+/);
  assert.doesNotMatch(await metadata.innerText(), /Quota|Off low/);
  assert.ok(await metadata.locator('span').evaluateAll(spans => new Set(spans.map(span => span.offsetTop)).size === 1));
  await click(a, 'Save & exit');
  await a.locator('#sharedMatchPanel').waitFor();
  await a.locator('#sharedLiveComparisons').getByText(/Common holes: 0 front · 0 back · 0 overall/).first().waitFor();
  await click(b, 'Refresh now');
  await b.locator('#sharedMatchPanel [data-card="1"]').click();
  const opponentGross = b.locator('#quotaCardPanel').getByRole('row', { name: /^Gross/ }).first();
  assert.equal(await opponentGross.getByRole('cell').first().textContent(), '—');
  await click(b, 'Back');
  await click(a, 'Home');
  await a.getByRole('button', { name: new RegExp(`Resume Match Quota .*Match ${code}`, 'i') }).waitFor();
  await a.reload();
  await a.getByRole('button', { name: new RegExp(`Resume Match Quota .*Match ${code}`, 'i') }).click();
  await a.locator('[data-score="1"]').click();
  await a.locator('#quotaEntryPanel h2').getByText(teamAText, { exact: true }).waitFor();
  await aEditor.getByText('5 strokes · 2 pts').waitFor();
  await a.route('**/.netlify/functions/shared-match', async route => {
    if (route.request().postDataJSON().action === 'update') await route.abort();
    else await route.continue();
  });
  await aEditor.locator('[data-gross="6"]').click();
  await a.getByText(/Draft kept on this device/).waitFor();
  assert.ok(await a.evaluate(() => Object.keys(localStorage).some(key => key.startsWith('colonialQuotaDraft:'))));
  await a.unroute('**/.netlify/functions/shared-match');
  await aEditor.locator('[data-gross="5"]').click();
  await a.getByText('Scores saved', { exact: true }).waitFor();
  const overflow = await a.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  assert.equal(overflow, false);
  await click(a, 'Review scorecard');
  assert.ok(await a.getByRole('button', { name: 'Confirm and lock scores' }).isDisabled());
  await click(a, 'Edit scores');
  await a.getByLabel('Jump to hole').selectOption({ value: '17' });
  assert.equal(await a.locator('#quotaEntryPanel .live-hole-nav strong').textContent(), 'Hole 18 · Par 5');
  await click(a, 'Save & exit');
  await a.locator('#sharedMatchPanel [data-score="1"]').waitFor();

  // Fill the remaining cells through the same scoring API for fast full-round review.
  for (const [i, session] of [aSession, bSession].entries()) {
    const state = (await backend.api({ action: 'state', code, captains: session.captains })).payload;
    const team = state.teams[i];
    const scores = team.playerNames.map(() => quota.course.pars.map(par => i === 0 ? par : par + 5));
    const result = await backend.api({ action: 'update', code, teamId: team.id, slotNumber: i + 1,
      captainToken: session.captains[team.id], scores, currentHole: 17, revision: team.updatedAt });
    assert.equal(result.status, 200, JSON.stringify(result.payload));
  }
  for (const [i, page] of [a, b].entries()) {
    await Promise.all([
      page.waitForResponse(response => response.url().endsWith('/shared-match') && response.request().postDataJSON().action === 'state'),
      click(page, 'Refresh now')
    ]);
    await page.locator('[data-score="' + (i + 1) + '"]').click();
    await click(page, 'Review scorecard');
    assert.equal(await page.locator('#quotaCardPanel input[type=checkbox]').count(), 0);
    await click(page, 'Confirm and lock scores');
    await page.locator(i ? '#completedMatchPanel' : '#sharedMatchPanel').waitFor();
  }

  assert.equal(await b.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1), false);
  await click(creator, 'Refresh now');
  await creator.getByRole('heading', { name: `Completed Match ${code}` }).waitFor();
  await creator.getByRole('heading', { name: 'Team leaderboard' }).waitFor();
  await creator.getByRole('heading', { name: 'Individual leaderboard' }).waitFor();
  await creator.getByRole('heading', { name: 'Bet results and settlement' }).waitFor();
  await creator.getByRole('heading', { name: 'Team Overall 18 holes', exact: true }).waitFor();
  const ballSummary = creator.locator('#completedMatchResults section').filter({
    has: creator.getByRole('heading', { name: 'HCP 1 / 2 Ball', exact: true })
  });
  await ballSummary.getByRole('row', { name: /2 Ball Back 9/ }).waitFor();
  await ballSummary.getByText(/owes Team .*? \$16\.00 per man/).waitFor();
  await creator.getByRole('heading', { name: 'HCP Skins', exact: true }).waitFor();
  await creator.locator('#completedMatchResults').getByText('Hole-by-hole skins', { exact: true }).click();
  await creator.getByRole('columnheader', { name: 'Stroke index', exact: true }).waitFor();
  await creator.locator('#completedMatchPanel [data-card="1"]').click();
  await creator.locator('#quotaCardPanel').getByRole('columnheader', { name: 'Front 9', exact: true }).first().waitFor();
  await click(creator, 'Back');
  await click(creator, 'Home');
  await creator.getByRole('button', { name: new RegExp(`Completed Match Quota .*Match ${code}`, 'i') }).click();
  await click(creator, 'Delete completed match');
  await creator.locator('#sharedHomePanel').waitFor();

  // Reproduce the scenario where one scorekeeper claims and locks both teams.
  const singleDevice = await backend.api({
    action: 'create', gameType: 'quota', quota: { competition: 'team', bets: [],
      teams: ['North', 'South'].map(name => Array.from({ length: 3 }, (_, i) => ({
        id: randomUUID(), name: `${name} ${i + 1}`, index: 8.4, tee: 'Silver'
      }))) }
  });
  assert.equal(singleDevice.status, 200);
  const singleCode = singleDevice.payload.match.code;
  await click(a, 'Home');
  await click(a, 'Join a Match');
  await a.getByLabel('4-digit match code').fill(singleCode);
  await click(a, 'Open match');
  for (const slot of [1, 2]) {
    await a.locator(`[data-claim="${slot}"]`).click();
    await a.locator('#quotaEntryPanel').waitFor();
    await click(a, 'Save & exit');
    await a.locator(`[data-score="${slot}"]`).waitFor();
  }
  const singleSession = await a.evaluate(() => JSON.parse(localStorage.getItem('colonialSharedMatchV72')));
  assert.equal(Object.keys(singleSession.captains).length, 2);
  const singleAuth = { code: singleCode, captains: singleSession.captains };
  for (const slot of [1, 2]) {
    const current = await backend.api({ action: 'state', ...singleAuth });
    const team = current.payload.teams[slot - 1];
    const scores = team.playerNames.map(() => quota.course.pars.map((par, i) => i === 17 ? null : par));
    const update = await backend.api({
      action: 'update', ...singleAuth, slotNumber: slot, teamId: team.id,
      captainToken: singleAuth.captains[team.id], scores, currentHole: 17, revision: team.updatedAt
    });
    assert.equal(update.status, 200, JSON.stringify(update.payload));
    await click(a, 'Refresh now');
    await a.waitForFunction(
      ({ teamId, updatedAt }) => sharedState.teams.some(t => t.id === teamId && t.updatedAt === updatedAt),
      { teamId: team.id, updatedAt: update.payload.team.updatedAt }
    );
    await a.locator(`[data-score="${slot}"]`).click();
    await click(a, 'Review scorecard');
    assert.ok(await a.getByRole('button', { name: 'Confirm and lock scores' }).isDisabled());
    await click(a, 'Edit scores');
    for (const index of [0, 1, 2]) {
      await a.locator(`[data-quota-player="${index}"] [data-gross="5"]`).click();
    }
    await click(a, 'Review scorecard');
    assert.equal(await a.locator('#quotaCardPanel input[type=checkbox]').count(), 0);
    await click(a, 'Confirm and lock scores');
    if (slot === 1) await a.locator('[data-score="2"]').waitFor();
    else await a.getByRole('heading', { name: `Completed Match ${singleCode}` }).waitFor();
    const locked = await backend.api({ action: 'state', ...singleAuth });
    assert.deepEqual(locked.payload.teams.map(t => t.confirmed), [true, slot === 2]);
  }

  // A shared link opens the roster on a new device and remembers its access.
  await guest.goto(rosterLink);
  await guest.getByRole('button', { name: 'Edit Paul', exact: true }).waitFor();
  assert.equal(new URL(guest.url()).hash, '');
  assert.equal(await guest.evaluate(() => localStorage.getItem('colonialQuotaRosterKey')), rosterToken);
  await guest.getByText('Saved group roster connected').click();
  await guest.evaluate(() => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async text => { window.testCopiedRosterUrl = text; }
    } });
  });
  await click(guest, 'Share roster access');
  await guest.getByText('Roster link copied. Paste it into a message to share it.').waitFor();
  assert.equal(await guest.evaluate(() => window.testCopiedRosterUrl), rosterLink);

  await guest.getByRole('checkbox', { name: 'Paul', exact: true }).check();
  await guest.getByRole('checkbox', { name: 'Sam', exact: true }).check();
  await click(guest, 'Remove players');
  const removeForm = guest.getByRole('form', { name: 'Remove players from roster' });
  assert.ok(await removeForm.getByRole('button', { name: 'Remove selected players' }).isDisabled());
  await removeForm.getByRole('checkbox', { name: 'Sam', exact: true }).check();
  await removeForm.getByRole('button', { name: 'Cancel', exact: true }).click();
  assert.ok(await guest.getByRole('checkbox', { name: 'Sam', exact: true }).isChecked());

  await click(guest, 'Remove players');
  await removeForm.getByRole('checkbox', { name: 'Sam', exact: true }).check();
  await removeForm.getByRole('checkbox', { name: 'Alex', exact: true }).check();
  await removeForm.getByRole('button', { name: 'Remove selected players' }).click();
  await guest.getByText('2 golfers removed from the shared roster.').waitFor();
  assert.ok(await guest.getByRole('checkbox', { name: 'Paul', exact: true }).isChecked());
  assert.equal(await guest.getByRole('checkbox', { name: 'Sam', exact: true }).count(), 0);
  const reducedRoster = await backend.api({ action: 'roster-read', token: rosterToken });
  assert.equal(reducedRoster.payload.golfers.length, 8);
  assert.ok(reducedRoster.payload.golfers.every(golfer => !['Sam', 'Alex'].includes(golfer.name)));

  const different = await backend.api({ action: 'roster-create' });
  assert.equal(different.status, 200);
  const otherRosterToken = different.payload.token;
  const otherLink = `${url}/#quota-roster=${otherRosterToken}`;
  await guest.goto(otherLink);
  await guest.getByRole('button', { name: 'Keep current roster' }).waitFor();
  await guest.getByRole('button', { name: 'Edit Paul', exact: true }).waitFor();
  await click(guest, 'Keep current roster');
  assert.equal(await guest.evaluate(() => localStorage.getItem('colonialQuotaRosterKey')), rosterToken);
  await guest.goto(otherLink);
  await click(guest, 'Switch roster');
  await guest.locator('[data-select]').first().waitFor({ state: 'detached' });
  assert.equal(await guest.evaluate(() => localStorage.getItem('colonialQuotaRosterKey')), otherRosterToken);
  assert.equal(new URL(guest.url()).hash, '');

  await creator.reload();
  await click(creator, 'Start a Match');
  await creator.selectOption('#sharedGameType', 'one_two_plus_three');
  assert.equal(await creator.locator('#sharedPlayerCount').inputValue(), '5');
  await click(creator, 'Create match code');
  await creator.locator('#sharedMatchPanel').waitFor();
  await creator.getByRole('button', { name: 'Claim team' }).first().click();
  const legacyNames = creator.locator('.shared-claim-name');
  for (let i = 0; i < 5; i++) await legacyNames.nth(i).fill('Golfer ' + (i + 1));
  await click(creator, 'Begin scoring');
  await creator.locator('#liveEntryPanel').waitFor();
  const legacy = await creator.evaluate(() => {
    const players = [5, 4, 3, 6, 7].map(score => ({ scores: Array(18).fill(score) }));
    return {
      four: calculateBallScores(players.slice(0, 4), 'one_two'),
      five: calculateBallScores(players, 'one_two'),
      fiveCombined: calculateBallScores(players, 'one_two_plus_three'),
      press: calculateNineMatch([1, 1, -1, 0, 1, 0, 0, 0, 0], 'Paul', 'Steve')
    };
  });
  for (const result of [legacy.four, legacy.five, legacy.fiveCombined]) {
    assert.equal(result.oneBall[0], 3);
  }
  assert.equal(legacy.four.secondGame[0], 4);
  assert.equal(legacy.five.secondGame[0], 4);
  assert.equal(legacy.fiveCombined.secondGame[0], 9);
  assert.equal(legacy.press.pressAfterHole, 2);
  assert.equal(legacy.press.states[2].display, '1-1');
  assert.equal(legacy.press.finalDisplay, '2-0');

  await creator.locator('#saveExitLiveButton').click();
  await creator.locator('#sharedMatchPanel').waitFor();
  const ballSession = await creator.evaluate(() => JSON.parse(localStorage.getItem('colonialSharedMatchV72')));
  const ballCode = ballSession.code;
  const ballMatch = await backend.api({ action: 'state', code: ballCode });
  const firstTeam = ballMatch.payload.teams[0];
  const otherTeam = await backend.api({ action: 'claim', code: ballCode, slotNumber: 2, teamName: 'Other',
    playerNames: Array.from({ length: 5 }, (_, i) => 'Other ' + (i + 1)) });
  assert.equal(otherTeam.status, 200);
  for (const [team, captainToken, score] of [
    [firstTeam, ballSession.captains[firstTeam.id], 4], [otherTeam.payload.team, otherTeam.payload.captainToken, 5]
  ]) {
    const result = await backend.api({ action: 'confirm', code: ballCode, teamId: team.id, captainToken, verified: true,
      scores: team.playerNames.map(() => Array(18).fill(score)) });
    assert.equal(result.status, 200);
  }
  await click(creator, 'Refresh now');
  await creator.getByText(/Team Other 1 owes Team Golfer 1 \$80 per man/).waitFor();
  // Quota remembers participants even when the scorekeeper uses no shared roster.
  const localRoster = await browser.newContext(contextOptions);
  const local = await localRoster.newPage();
  local.setDefaultTimeout(6500);
  local.on('pageerror', error => errors.push(error.message));
  local.on('dialog', dialog => dialog.accept());
  await gotoSetup(local, url);
  await local.getByLabel('Competition').selectOption('individual');
  for (const [name, tee] of [['Regular Golfer', 'Gold'], ['Visiting Golfer', 'Blue'], ['Unused Golfer', 'Gold']]) {
    await click(local, 'Add golfer');
    assert.equal(await local.getByLabel('Tee', { exact: true }).inputValue(), 'Gold');
    await local.getByLabel('Name', { exact: true }).fill(name);
    await local.getByLabel('HCP Index', { exact: true }).fill('8.4');
    await local.getByLabel('Tee', { exact: true }).selectOption(tee);
    await click(local, 'Save golfer');
    await local.getByRole('button', { name: `Edit ${name}`, exact: true }).waitFor();
  }
  await local.getByRole('checkbox', { name: 'Unused Golfer', exact: true }).uncheck();
  const createLocalRound = async () => {
    await click(local, 'Review selected golfers');
    await click(local, 'Confirm golfers');
    await click(local, 'Assign scoring groups');
    await click(local, 'Create match code');
    await local.locator('#sharedMatchCode').waitFor();
  };
  await createLocalRound();
  await gotoSetup(local, url);
  await local.getByRole('row', { name: /Regular Golfer.*Gold.*8.4/ }).waitFor();
  await local.getByRole('row', { name: /Visiting Golfer.*Blue.*8.4/ }).waitFor();
  assert.equal(await local.getByRole('row', { name: /Unused Golfer/ }).count(), 0);
  assert.equal(await local.locator('[data-select]:checked').count(), 0);
  await click(local, 'Edit Regular Golfer');
  await local.getByLabel('HCP Index', { exact: true }).fill('9.3');
  await click(local, 'Save golfer');
  await local.getByRole('checkbox', { name: 'Regular Golfer', exact: true }).check();
  await local.getByLabel('Competition').selectOption('individual');
  await createLocalRound();
  await gotoSetup(local, url);
  assert.equal(await local.getByRole('row', { name: /Regular Golfer.*Gold.*9.3/ }).count(), 1);
  await local.getByRole('row', { name: /Visiting Golfer.*Blue.*8.4/ }).waitFor();
  await click(local, 'Edit Visiting Golfer');
  await click(local, 'Remove golfer');
  await local.getByRole('row', { name: /Visiting Golfer/ }).waitFor({ state: 'detached' });
  await gotoSetup(local, url);
  assert.equal(await local.getByRole('row', { name: /Visiting Golfer/ }).count(), 0);

  assert.deepEqual(errors, []);
});
